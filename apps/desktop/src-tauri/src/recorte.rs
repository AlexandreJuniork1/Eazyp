//! Olho da raposa: a pessoa marca um pedaço da tela e ele vira a imagem do pedido.
//! A imagem fica só na memória: nunca vai para o disco nem para o registro.

use std::ffi::c_void;
use std::ptr::null_mut;
use std::sync::{Mutex, PoisonError};
use std::time::Duration;

use base64::{Engine, engine::general_purpose::STANDARD};
use serde::Deserialize;
use tauri::{AppHandle, Manager, WebviewWindow, WebviewWindowBuilder};
use tokio::sync::oneshot;
use windows_sys::Win32::Graphics::Gdi::{
    BITMAPINFO, BITMAPINFOHEADER, CreateCompatibleDC, CreateDIBSection, DIB_RGB_COLORS, DeleteDC,
    DeleteObject, GdiFlush, GetDC, HALFTONE, HBITMAP, HDC, HGDIOBJ, ReleaseDC, SRCCOPY,
    SelectObject, SetBrushOrgEx, SetStretchBltMode, StretchBlt,
};

pub const JANELA_RECORTE: &str = "recorte";
/// Lados máximos, do preferido ao menor. O último sempre cabe em `LIMITE_IMAGEM`.
const LADOS: [i32; 3] = [1568, 1200, 900];
/// Tamanho máximo da imagem em base64, abaixo do limite dos três provedores.
pub const LIMITE_IMAGEM: usize = 5_000_000;
/// Menor que isto, em pixels, foi um clique sem querer.
const MINIMO: i32 = 8;
/// O Windows leva um instante para apagar da tela a janela fechada.
const ESPERA_SUMIR: Duration = Duration::from_millis(300);
/// Se a página da seleção falhar, a tela não pode ficar coberta para sempre.
const LIMITE_ESCOLHA: Duration = Duration::from_secs(60);
const FALHA: &str = "Não consegui capturar a tela. Tente de novo.";

type Escolha = Option<Area>;
/// Presente enquanto a pessoa escolhe: também impede dois recortes ao mesmo tempo.
static ESCOLHA: Mutex<Option<oneshot::Sender<Escolha>>> = Mutex::new(None);

/// Pedaço marcado, em frações da janela: assim a escala do monitor não entra na conta.
#[derive(Deserialize, Clone, Copy)]
pub struct Area {
    x: f64,
    y: f64,
    largura: f64,
    altura: f64,
}

/// Retângulo da tela, em pixels físicos. A origem pode ser negativa.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Retangulo {
    x: i32,
    y: i32,
    largura: i32,
    altura: i32,
}

// ---- Fluxo ----

/// Esconde o Eazyp, deixa a pessoa marcar e devolve o PNG em base64. Vazio se ela desistiu.
#[tauri::command]
pub async fn recortar(app: AppHandle) -> Result<Option<String>, String> {
    let (envia, recebe) = oneshot::channel();
    {
        let mut escolha = ESCOLHA.lock().unwrap_or_else(PoisonError::into_inner);
        if escolha.is_some() {
            return Ok(None);
        }
        *escolha = Some(envia);
    }
    let raposa = app.get_webview_window(crate::JANELA);
    let visivel = raposa
        .as_ref()
        .is_some_and(|raposa| raposa.is_visible().unwrap_or(false));

    let resultado = escolher_e_capturar(&app, recebe).await;

    // Qualquer que seja a saída, tudo volta como estava.
    concluir_recorte(None);
    if let Some(janela) = app.get_webview_window(JANELA_RECORTE) {
        let _ = janela.destroy();
    }
    if visivel && let Some(raposa) = &raposa {
        let _ = raposa.show();
    }
    if let Err(erro) = crate::painel::abrir(&app) {
        crate::registro::erro(format!("não foi possível reabrir o painel: {erro}"));
    }
    resultado.map_err(|erro| {
        crate::registro::erro(format!("não foi possível recortar a tela: {erro}"));
        FALHA.into()
    })
}

/// A pessoa está marcando a tela.
pub fn em_andamento() -> bool {
    ESCOLHA
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
        .is_some()
}

/// Chamado pela janela de seleção. Sem área, a pessoa desistiu.
#[tauri::command]
pub fn concluir_recorte(area: Option<Area>) {
    let escolha = ESCOLHA
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
        .take();
    if let Some(escolha) = escolha {
        let _ = escolha.send(area);
    }
}

async fn escolher_e_capturar(
    app: &AppHandle,
    recebe: oneshot::Receiver<Escolha>,
) -> Result<Option<String>, String> {
    esconder(app).map_err(|e| e.to_string())?;
    let janela = abrir_selecao(app).map_err(|e| e.to_string())?;
    let Ok(Ok(Some(area))) = tokio::time::timeout(LIMITE_ESCOLHA, recebe).await else {
        return Ok(None);
    };
    // Medida real da janela, e não a pedida: é sobre ela que a pessoa marcou.
    let origem = janela.inner_position().map_err(|e| e.to_string())?;
    let tamanho = janela.inner_size().map_err(|e| e.to_string())?;
    let Some(retangulo) = em_pixels(area, (origem.x, origem.y), (tamanho.width, tamanho.height))
    else {
        return Ok(None);
    };
    janela.destroy().map_err(|e| e.to_string())?;
    // De novo: a bandeja pode ter trazido a raposa durante a escolha.
    esconder(app).map_err(|e| e.to_string())?;
    tokio::time::sleep(ESPERA_SUMIR).await;
    tauri::async_runtime::spawn_blocking(move || capturar(retangulo))
        .await
        .map_err(|e| e.to_string())?
        .map(Some)
        .map_err(Into::into)
}

fn esconder(app: &AppHandle) -> tauri::Result<()> {
    crate::balao::calar(app);
    crate::painel::esconder(app)?;
    match app.get_webview_window(crate::JANELA) {
        Some(raposa) => raposa.hide(),
        None => Ok(()),
    }
}

/// Cobre o monitor da raposa com a janela de seleção.
// shortcut: só o monitor da raposa; criar uma janela por monitor se pedirem para marcar em outro.
fn abrir_selecao(app: &AppHandle) -> tauri::Result<WebviewWindow> {
    let config = app
        .config()
        .app
        .windows
        .iter()
        .find(|janela| janela.label == JANELA_RECORTE)
        .ok_or(tauri::Error::WindowNotFound)?;
    let raposa = app
        .get_webview_window(crate::JANELA)
        .ok_or(tauri::Error::WindowNotFound)?;
    let monitor = raposa
        .current_monitor()?
        .or(raposa.primary_monitor()?)
        .ok_or(tauri::Error::WindowNotFound)?;
    let janela = WebviewWindowBuilder::from_config(app, config)?.build()?;
    // A posição vem antes: mudar de monitor pode mudar a escala e, com ela, o tamanho.
    janela.set_position(*monitor.position())?;
    janela.set_size(*monitor.size())?;
    janela.show()?;
    janela.set_focus()?;
    Ok(janela)
}

// ---- Contas ----

/// Converte a marcação para pixels da tela. Vazio se for pequena demais ou inválida.
fn em_pixels(area: Area, origem: (i32, i32), janela: (u32, u32)) -> Option<Retangulo> {
    if ![area.x, area.y, area.largura, area.altura]
        .iter()
        .all(|valor| valor.is_finite())
    {
        return None;
    }
    // O mouse pode soltar fora da janela: a ponta fica presa na borda.
    let ponto =
        |fracao: f64, total: u32| (fracao.clamp(0.0, 1.0) * f64::from(total)).round() as i32;
    let (x, y) = (ponto(area.x, janela.0), ponto(area.y, janela.1));
    let largura = ponto(area.x + area.largura, janela.0) - x;
    let altura = ponto(area.y + area.altura, janela.1) - y;
    (largura >= MINIMO && altura >= MINIMO).then_some(Retangulo {
        x: origem.0 + x,
        y: origem.1 + y,
        largura,
        altura,
    })
}

/// Reduz mantendo a proporção até o lado maior caber; nunca amplia.
fn reduzir(largura: i32, altura: i32, maximo: i32) -> (i32, i32) {
    let maior = largura.max(altura);
    if maior <= maximo {
        return (largura, altura);
    }
    let lado = |valor: i32| {
        ((f64::from(valor) * f64::from(maximo) / f64::from(maior)).round() as i32).max(1)
    };
    (lado(largura), lado(altura))
}

// ---- Captura ----

/// A tela inteira como origem; solta ao sair, inclusive em erro.
struct Tela(HDC);

impl Drop for Tela {
    fn drop(&mut self) {
        // SAFETY: o contexto veio de `GetDC(null)`, nesta mesma thread.
        unsafe { ReleaseDC(null_mut(), self.0) };
    }
}

/// Imagem em memória de 32 bits, com a primeira linha em cima.
struct Folha {
    contexto: HDC,
    mapa: HBITMAP,
    anterior: HGDIOBJ,
    pixels: *const u8,
    largura: i32,
    altura: i32,
}

impl Folha {
    fn nova(largura: i32, altura: i32) -> Option<Self> {
        if largura <= 0 || altura <= 0 {
            return None;
        }
        // SAFETY: estrutura só de números, em que zero é válido.
        let mut info: BITMAPINFO = unsafe { std::mem::zeroed() };
        info.bmiHeader.biSize = size_of::<BITMAPINFOHEADER>() as u32;
        info.bmiHeader.biWidth = largura;
        info.bmiHeader.biHeight = -altura; // negativo: a primeira linha fica em cima
        info.bmiHeader.biPlanes = 1;
        info.bmiHeader.biBitCount = 32;
        let mut pixels: *mut c_void = null_mut();
        // SAFETY: `info` e `pixels` vivem durante as chamadas, e cada falha solta o que já existe.
        unsafe {
            let contexto = CreateCompatibleDC(null_mut());
            if contexto.is_null() {
                return None;
            }
            let mapa = CreateDIBSection(
                null_mut(),
                &info,
                DIB_RGB_COLORS,
                &mut pixels,
                null_mut(),
                0,
            );
            if mapa.is_null() {
                DeleteDC(contexto);
                return None;
            }
            Some(Self {
                contexto,
                mapa,
                anterior: SelectObject(contexto, mapa),
                pixels: pixels.cast(),
                largura,
                altura,
            })
        }
    }

    /// Copia o pedaço da origem, ajustado ao tamanho da folha.
    fn copiar(&self, origem: HDC, de: Retangulo) -> bool {
        // SAFETY: os dois contextos estão vivos durante a chamada.
        unsafe {
            SetStretchBltMode(self.contexto, HALFTONE);
            SetBrushOrgEx(self.contexto, 0, 0, null_mut()); // exigido depois de HALFTONE
            let copiou = StretchBlt(
                self.contexto,
                0,
                0,
                self.largura,
                self.altura,
                origem,
                de.x,
                de.y,
                de.largura,
                de.altura,
                SRCCOPY,
            );
            GdiFlush();
            copiou != 0
        }
    }

    /// Cores em RGB; o Windows guarda em BGRX.
    fn rgb(&self) -> Vec<u8> {
        let bytes = self.largura as usize * self.altura as usize * 4;
        // SAFETY: a folha tem 4 bytes por pixel, sem sobra nas linhas, e vive enquanto `self`.
        let pixels = unsafe { std::slice::from_raw_parts(self.pixels, bytes) };
        pixels
            .as_chunks::<4>()
            .0
            .iter()
            .flat_map(|cor| [cor[2], cor[1], cor[0]])
            .collect()
    }
}

impl Drop for Folha {
    fn drop(&mut self) {
        // SAFETY: tudo foi criado em `nova`; o mapa só pode ser apagado fora do contexto.
        unsafe {
            SelectObject(self.contexto, self.anterior);
            DeleteObject(self.mapa);
            DeleteDC(self.contexto);
        }
    }
}

fn capturar(de: Retangulo) -> Result<String, &'static str> {
    // SAFETY: nulo pede a tela inteira, com todos os monitores.
    let tela = Tela(unsafe { GetDC(null_mut()) });
    if tela.0.is_null() {
        return Err("sem acesso à tela");
    }
    fotografar(tela.0, de)
}

fn fotografar(origem: HDC, de: Retangulo) -> Result<String, &'static str> {
    for maximo in LADOS {
        let (largura, altura) = reduzir(de.largura, de.altura, maximo);
        let folha = Folha::nova(largura, altura).ok_or("sem memória para a imagem")?;
        if !folha.copiar(origem, de) {
            return Err("a cópia da tela falhou");
        }
        let imagem = STANDARD.encode(
            png(&folha.rgb(), largura, altura).map_err(|_| "não foi possível gerar o PNG")?,
        );
        if imagem.len() <= LIMITE_IMAGEM {
            return Ok(imagem);
        }
    }
    Err("a imagem ficou grande demais")
}

fn png(rgb: &[u8], largura: i32, altura: i32) -> Result<Vec<u8>, png::EncodingError> {
    let mut saida = Vec::new();
    let mut codificador = png::Encoder::new(&mut saida, largura as u32, altura as u32);
    codificador.set_color(png::ColorType::Rgb);
    codificador.set_depth(png::BitDepth::Eight);
    let mut escritor = codificador.write_header()?;
    escritor.write_image_data(rgb)?;
    escritor.finish()?;
    Ok(saida)
}

/// Confere se o texto é um PNG em base64 dentro do limite.
pub fn e_png(imagem: &str) -> bool {
    imagem.len() <= LIMITE_IMAGEM
        && STANDARD
            .decode(imagem)
            .is_ok_and(|bytes| bytes.starts_with(b"\x89PNG\r\n\x1a\n"))
}

#[cfg(test)]
mod testes {
    use windows_sys::Win32::Graphics::Gdi::SetPixel;

    use super::*;

    fn area(x: f64, y: f64, largura: f64, altura: f64) -> Area {
        Area {
            x,
            y,
            largura,
            altura,
        }
    }

    #[test]
    fn converte_para_pixels_com_escala_e_origem_negativa() {
        // Monitor de 2880x1800 (escala de 150%) à esquerda e acima do principal.
        assert_eq!(
            em_pixels(area(0.25, 0.5, 0.5, 0.25), (-2880, -200), (2880, 1800)),
            Some(Retangulo {
                x: -2160,
                y: 700,
                largura: 1440,
                altura: 450
            })
        );
        // 125%: 100 de 1536 pontos lógicos são 125 de 1920 pixels.
        let quinto = em_pixels(
            area(100.0 / 1536.0, 0.0, 100.0 / 1536.0, 1.0),
            (0, 0),
            (1920, 1080),
        )
        .unwrap();
        assert_eq!((quinto.x, quinto.largura), (125, 125));
    }

    #[test]
    fn prende_na_borda_e_recusa_o_pequeno_ou_invalido() {
        assert_eq!(
            em_pixels(area(-0.5, 0.5, 2.0, 2.0), (10, 20), (1000, 1000)),
            Some(Retangulo {
                x: 10,
                y: 520,
                largura: 1000,
                altura: 500
            })
        );
        let tela = (1000, 1000);
        assert!(em_pixels(area(0.0, 0.0, 0.008, 0.008), (0, 0), tela).is_some());
        assert!(em_pixels(area(0.0, 0.0, 0.007, 0.5), (0, 0), tela).is_none());
        assert!(em_pixels(area(0.0, 0.0, 0.5, 0.007), (0, 0), tela).is_none());
        assert!(em_pixels(area(0.5, 0.5, -0.4, -0.4), (0, 0), tela).is_none());
        assert!(em_pixels(area(f64::NAN, 0.0, 1.0, 1.0), (0, 0), tela).is_none());
    }

    #[test]
    fn reduz_mantendo_a_proporcao_e_nunca_amplia() {
        assert_eq!(reduzir(800, 600, 1568), (800, 600));
        assert_eq!(reduzir(3136, 1568, 1568), (1568, 784));
        assert_eq!(reduzir(1000, 4000, 1568), (392, 1568));
        assert_eq!(reduzir(8, 7680, 1568), (2, 1568));
        assert_eq!(reduzir(1, 7680, 1568), (1, 1568));
    }

    /// Lê de volta o PNG em base64: (largura, altura, cores).
    fn abrir(imagem: &str) -> (u32, u32, Vec<u8>) {
        let bytes = STANDARD.decode(imagem).unwrap();
        let mut leitor = png::Decoder::new(std::io::Cursor::new(bytes))
            .read_info()
            .unwrap();
        let mut cores = vec![0; leitor.output_buffer_size().unwrap()];
        let quadro = leitor.next_frame(&mut cores).unwrap();
        (quadro.width, quadro.height, cores)
    }

    // A origem é uma imagem em memória: o teste nunca olha a tela da pessoa.
    #[test]
    fn fotografa_o_pedaco_certo_com_as_cores_na_ordem() {
        let origem = Folha::nova(20, 20).unwrap();
        // SAFETY: a folha está viva; a cor do Windows é 0x00BBGGRR.
        unsafe { SetPixel(origem.contexto, 5, 7, 0x0033_2211) };
        let de = Retangulo {
            x: 5,
            y: 7,
            largura: 10,
            altura: 9,
        };
        let imagem = fotografar(origem.contexto, de).unwrap();
        assert!(e_png(&imagem));
        let (largura, altura, cores) = abrir(&imagem);
        assert_eq!((largura, altura), (10, 9));
        assert_eq!(cores[..6], [0x11, 0x22, 0x33, 0, 0, 0]);
    }

    #[test]
    fn fotografa_grande_reduzindo() {
        let origem = Folha::nova(3136, 100).unwrap();
        let de = Retangulo {
            x: 0,
            y: 0,
            largura: 3136,
            altura: 100,
        };
        let (largura, altura, _) = abrir(&fotografar(origem.contexto, de).unwrap());
        assert_eq!((largura, altura), (1568, 50));
    }

    #[test]
    fn a_menor_reducao_sempre_cabe_no_limite() {
        // Pior caso: imagem que não comprime, com folga para o cabeçalho e os filtros.
        let lado = LADOS[2] as usize;
        assert!((lado * lado * 3 + 100_000).div_ceil(3) * 4 < LIMITE_IMAGEM);
    }

    #[test]
    fn so_aceita_png_em_base64() {
        assert!(e_png(&STANDARD.encode(b"\x89PNG\r\n\x1a\nresto")));
        assert!(!e_png(&STANDARD.encode(b"\xff\xd8\xff\xe0 jpeg")));
        assert!(!e_png("não é base64"));
        assert!(!e_png(""));
        let mut grande = b"\x89PNG\r\n\x1a\n".to_vec();
        grande.resize(LIMITE_IMAGEM, 0);
        assert!(!e_png(&STANDARD.encode(grande)));
    }
}
