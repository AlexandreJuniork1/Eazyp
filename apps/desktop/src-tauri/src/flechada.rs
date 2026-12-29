//! Flechada: troca o texto selecionado em qualquer programa pelo prompt pronto.
//! Aqui ficam a tecla, a cópia da seleção, o voo da flecha e a colagem. Quem fala com a IA é o
//! painel, que já conhece o provedor escolhido e guarda o resultado caso não dê para colar.

use std::ffi::c_void;
use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::thread::sleep;
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut};
use windows_sys::Win32::Foundation::{POINT, RECT};
use windows_sys::Win32::System::Threading::GetCurrentProcessId;
use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
    GetAsyncKeyState, INPUT, INPUT_0, INPUT_KEYBOARD, KEYBDINPUT, KEYEVENTF_KEYUP, MAPVK_VK_TO_VSC,
    MapVirtualKeyW, SendInput,
};
use windows_sys::Win32::UI::WindowsAndMessaging::{
    GetClassNameW, GetCursorPos, GetForegroundWindow, GetWindowRect, GetWindowThreadProcessId,
};

use crate::balao::JANELA_BALAO;
use crate::painel::JANELA_PAINEL;

mod transferencia;

/// O mesmo limite do campo do painel.
const LIMITE: usize = 8_000;
const VOO_MS: u64 = 420;
/// Folga em volta do voo, em pixels lógicos, para a flecha não ser cortada.
const FOLGA: f64 = 110.0;
/// Tempo para a flecha bater e sumir.
const ESPERA_DA_BATIDA: Duration = Duration::from_millis(400);
/// Tempo, depois da batida, para um programa lento ler o que foi colado antes de a cópia da
/// pessoa voltar.
const ESPERA_DA_COLAGEM: Duration = Duration::from_millis(1_100);
const ESPERA_DA_COPIA: Duration = Duration::from_millis(1_500);
const SEM_SELECAO: &str = "Não achei texto selecionado aqui.";

const CTRL: u16 = 0x11;
/// Tecla sem função em nenhum teclado.
const TECLA_VAZIA: u16 = 0xE8;
/// Shift, Ctrl, Alt e as duas teclas Windows.
const MODIFICADORES: [u16; 5] = [0x10, CTRL, 0x12, 0x5B, 0x5C];
/// Nos terminais, Ctrl+C interrompe o que está rodando.
const TERMINAIS: [&str; 4] = [
    "ConsoleWindowClass",
    "CASCADIA_HOSTING_WINDOW_CLASS",
    "mintty",
    "PuTTY",
];

/// Uma captura ou colagem por vez: duas ao mesmo tempo misturariam as cópias.
static EM_USO: AtomicBool = AtomicBool::new(false);
static TECLA: AtomicUsize = AtomicUsize::new(0);

struct Vez;

impl Vez {
    fn pegar() -> Option<Self> {
        // `then_some` criaria e descartaria um `Vez` na recusa, soltando a trava de quem a tem.
        (!EM_USO.swap(true, Ordering::SeqCst)).then(|| Self)
    }
}

/// Há uma captura ou colagem em curso, com a cópia da pessoa guardada.
pub fn em_uso() -> bool {
    EM_USO.load(Ordering::SeqCst)
}

impl Drop for Vez {
    fn drop(&mut self) {
        EM_USO.store(false, Ordering::SeqCst);
    }
}

/// De onde o texto saiu. Vai ao painel e volta na hora de colar.
#[derive(Clone, Serialize, Deserialize)]
pub struct Alvo {
    texto: String,
    janela: i64,
    x: i32,
    y: i32,
    acao: crate::ia::Acao,
}

// ---- Tecla ----

/// (identificação gravada e usada no menu, nome mostrado). A primeira é o padrão.
pub const TECLAS: [(&str, &str); 4] = [
    ("flechada-alt-q", "Alt+Q"),
    ("flechada-f8", "F8"),
    ("flechada-ctrl-shift-q", "Ctrl+Shift+Q"),
    ("flechada-nenhuma", "Desligada"),
];

fn atalho(indice: usize) -> Option<Shortcut> {
    match indice {
        0 => Some(Shortcut::new(Some(Modifiers::ALT), Code::KeyQ)),
        1 => Some(Shortcut::new(None, Code::F8)),
        2 => Some(Shortcut::new(
            Some(Modifiers::CONTROL | Modifiers::SHIFT),
            Code::KeyQ,
        )),
        _ => None,
    }
}

fn arquivo(app: &AppHandle) -> Option<PathBuf> {
    app.path()
        .app_config_dir()
        .ok()
        .map(|pasta| pasta.join("flechada.txt"))
}

fn indice_de(id: &str) -> Option<usize> {
    TECLAS.iter().position(|(conhecido, _)| *conhecido == id)
}

/// Lê a tecla gravada. Vem antes do menu, que mostra qual está marcada.
pub fn carregar(app: &AppHandle) {
    let salvo = arquivo(app)
        .and_then(|caminho| fs::read_to_string(caminho).ok())
        .and_then(|texto| indice_de(texto.trim()));
    TECLA.store(salvo.unwrap_or(0), Ordering::SeqCst);
}

pub fn tecla_atual() -> usize {
    TECLA.load(Ordering::SeqCst)
}

fn ligar(app: &AppHandle, indice: usize) -> Result<(), String> {
    atalho(indice).map_or(Ok(()), |tecla| {
        app.global_shortcut()
            .register(tecla)
            .map_err(|e| e.to_string())
    })
}

/// Liga a tecla ao abrir o programa.
pub fn iniciar(app: &AppHandle) {
    if let Err(erro) = ligar(app, tecla_atual()) {
        crate::registro::erro(format!("não foi possível ligar a Flechada: {erro}"));
        // O balão ainda está carregando; sem o aviso, a pessoa apertaria a tecla à toa.
        let app = app.clone();
        std::thread::spawn(move || {
            sleep(Duration::from_secs(6));
            avisar(
                &app,
                "Outro programa usa a tecla da Flechada. Troque em Atalhos.",
            );
        });
    }
}

const OCUPADA: &str = "Outro programa já usa essa tecla.";

#[derive(Serialize)]
pub struct Teclas {
    atual: &'static str,
    opcoes: &'static [(&'static str, &'static str)],
}

#[tauri::command]
pub fn teclas_da_flechada() -> Teclas {
    Teclas {
        atual: TECLAS[tecla_atual()].0,
        opcoes: &TECLAS,
    }
}

#[tauri::command]
pub fn escolher_tecla(app: AppHandle, id: &str) -> Result<(), &'static str> {
    let trocou = trocar_tecla(&app, id);
    crate::bandeja::marcar_tecla(&app);
    trocou
}

/// Se a nova estiver ocupada, a anterior continua valendo.
pub fn trocar_tecla(app: &AppHandle, id: &str) -> Result<(), &'static str> {
    let Some(novo) = indice_de(id) else {
        return Ok(());
    };
    let antigo = tecla_atual();
    if novo == antigo {
        // Clicar de novo na mesma serve para tentar ligar a que falhou ao abrir.
        if atalho(novo).is_some_and(|tecla| !app.global_shortcut().is_registered(tecla))
            && ligar(app, novo).is_err()
        {
            return Err(OCUPADA);
        }
        return Ok(());
    }
    if let Err(erro) = ligar(app, novo) {
        crate::registro::erro(format!(
            "não foi possível trocar a tecla da Flechada: {erro}"
        ));
        return Err(OCUPADA);
    }
    if let Some(tecla) = atalho(antigo) {
        let _ = app.global_shortcut().unregister(tecla);
    }
    TECLA.store(novo, Ordering::SeqCst);
    let Some(caminho) = arquivo(app) else {
        return Ok(());
    };
    let gravado = caminho
        .parent()
        .map_or(Ok(()), fs::create_dir_all)
        .and_then(|()| fs::write(&caminho, id));
    if let Err(erro) = gravado {
        crate::registro::erro(format!(
            "não foi possível gravar a tecla da Flechada: {erro}"
        ));
    }
    Ok(())
}

// ---- Teclado e janelas ----

fn apertar(teclas: &[(u16, bool)]) {
    let entradas: Vec<INPUT> = teclas
        .iter()
        .map(|&(tecla, soltar)| INPUT {
            r#type: INPUT_KEYBOARD,
            Anonymous: INPUT_0 {
                ki: KEYBDINPUT {
                    wVk: tecla,
                    // SAFETY: só consulta a tabela do teclado.
                    wScan: unsafe { MapVirtualKeyW(u32::from(tecla), MAPVK_VK_TO_VSC) } as u16,
                    dwFlags: if soltar { KEYEVENTF_KEYUP } else { 0 },
                    time: 0,
                    dwExtraInfo: 0,
                },
            },
        })
        .collect();
    // SAFETY: a quantidade e o tamanho são os do vetor.
    unsafe {
        SendInput(
            entradas.len() as u32,
            entradas.as_ptr(),
            size_of::<INPUT>() as i32,
        )
    };
}

fn ctrl_mais(letra: u8) {
    let letra = u16::from(letra);
    apertar(&[(CTRL, false), (letra, false), (letra, true), (CTRL, true)]);
}

/// Com Alt ainda apertado, Ctrl+C viraria AltGr+C. Falso se a pessoa não soltar a tempo.
fn esperar_soltar(limite: Duration) -> bool {
    let inicio = Instant::now();
    loop {
        // SAFETY: só consulta o estado das teclas.
        let apertada = MODIFICADORES
            .iter()
            .any(|&tecla| unsafe { GetAsyncKeyState(i32::from(tecla)) } < 0);
        if !apertada {
            return true;
        }
        if inicio.elapsed() > limite {
            return false;
        }
        sleep(Duration::from_millis(10));
    }
}

fn janela_da_frente() -> i64 {
    // SAFETY: chamada sem argumentos.
    unsafe { GetForegroundWindow() as i64 }
}

fn classe(janela: i64) -> String {
    let mut nome = [0u16; 128];
    // SAFETY: o tamanho informado é o do vetor.
    let tamanho = unsafe { GetClassNameW(janela as *mut c_void, nome.as_mut_ptr(), 128) };
    String::from_utf16_lossy(&nome[..tamanho.max(0) as usize])
}

fn e_do_eazyp(janela: i64) -> bool {
    let mut processo = 0;
    // SAFETY: `processo` vive durante a chamada.
    unsafe {
        GetWindowThreadProcessId(janela as *mut c_void, &mut processo);
        processo == GetCurrentProcessId()
    }
}

/// Onde a flecha acerta: o mouse, que costuma estar no fim da seleção, ou o meio da janela.
fn mira(janela: i64) -> (i32, i32) {
    let mut mouse = POINT { x: 0, y: 0 };
    let mut area = RECT {
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
    };
    // SAFETY: as duas estruturas vivem durante as chamadas.
    unsafe {
        GetCursorPos(&mut mouse);
        GetWindowRect(janela as *mut c_void, &mut area);
    }
    let dentro =
        (area.left..area.right).contains(&mouse.x) && (area.top..area.bottom).contains(&mouse.y);
    if dentro {
        (mouse.x, mouse.y)
    } else {
        (
            area.left.midpoint(area.right),
            area.top.midpoint(area.bottom),
        )
    }
}

/// Lê a seleção do programa da frente e devolve na hora o que a pessoa tinha copiado.
fn ler_selecao() -> Result<String, &'static str> {
    let guardado =
        transferencia::guardar().ok_or("O copiar e colar está ocupado. Tente de novo.")?;
    let antes = transferencia::numero();
    ctrl_mais(b'C');
    let inicio = Instant::now();
    while transferencia::numero() == antes {
        if inicio.elapsed() > ESPERA_DA_COPIA {
            return Err(SEM_SELECAO);
        }
        sleep(Duration::from_millis(15));
    }
    // Alguns programas escrevem em mais de um passo.
    sleep(Duration::from_millis(40));
    let linha = transferencia::linha_sem_selecao();
    let celula = transferencia::celula_de_planilha();
    let texto = transferencia::ler_texto();
    transferencia::devolver(&guardado);
    // Cada linha do prompt cairia numa célula, por cima do que houver embaixo.
    if celula {
        return Err("Em célula eu não atiro. Selecione o texto dentro dela.");
    }
    texto
        .filter(|texto| !linha && !texto.trim().is_empty())
        .ok_or(SEM_SELECAO)
}

// ---- Fluxo ----

/// Fala pelo balão. Falso quando a raposa está silenciada, escondida ou com o painel aberto.
pub fn avisar(app: &AppHandle, texto: &str) -> bool {
    crate::balao::falar(app.clone(), texto.into()).unwrap_or(false)
}

fn estado(app: &AppHandle, nome: &str) {
    let _ = app.emit("mascote:estado", nome);
}

/// Chamado pelo atalho. Durante uma flechada, ou com o menu aberto, apertar de novo desiste.
pub fn disparar(app: &AppHandle) {
    // Soltar o Alt sozinho abriria o menu do programa e tiraria o foco do texto.
    apertar(&[(TECLA_VAZIA, false), (TECLA_VAZIA, true)]);
    if crate::escolha::responder(None) {
        return;
    }
    if crate::ia::em_andamento() {
        let _ = app.emit_to(JANELA_PAINEL, "flechada:cancelar", ());
        return;
    }
    let app = app.clone();
    // As esperas não podem travar as janelas.
    std::thread::spawn(move || {
        let Some(_vez) = Vez::pegar() else {
            return;
        };
        match capturar() {
            Ok(Some(mut alvo)) => {
                let escolha = crate::escolha::perguntar(&app, (alvo.x, alvo.y), || {
                    janela_da_frente() == alvo.janela
                });
                if let Some(acao) = escolha {
                    alvo.acao = acao;
                    let _ = app.emit_to(JANELA_PAINEL, "flechada:pedido", alvo);
                }
            }
            Ok(None) => {}
            Err(motivo) => {
                estado(&app, "alerta");
                avisar(&app, motivo);
            }
        }
    });
}

fn capturar() -> Result<Option<Alvo>, &'static str> {
    let janela = janela_da_frente();
    // No próprio painel já existe a seta.
    if janela == 0 || e_do_eazyp(janela) {
        return Ok(None);
    }
    if TERMINAIS.contains(&classe(janela).as_str()) {
        return Err("Em terminal eu não atiro. Use Ctrl+Shift+Espaço.");
    }
    let (x, y) = mira(janela);
    if !esperar_soltar(Duration::from_millis(1_500)) {
        return Err("Aperte e solte a tecla, sem segurar.");
    }
    if janela_da_frente() != janela {
        return Ok(None);
    }
    let texto = ler_selecao()?;
    if texto.chars().count() > LIMITE {
        return Err("Esse texto é grande demais para mim.");
    }
    Ok(Some(Alvo {
        texto,
        janela,
        x,
        y,
        acao: crate::ia::Acao::Prompt, // a pessoa escolhe em seguida
    }))
}

/// Troca a seleção pelo prompt. O painel já guardou o resultado: se não der, nada se perde.
#[tauri::command]
pub async fn colar_flechada(app: AppHandle, alvo: Alvo, prompt: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || {
        if colar(&app, &alvo, &prompt) {
            estado(&app, "neutro");
            // Página só de leitura aceita copiar e ignora colar, sem avisar ninguém.
            avisar(&app, "Flecha lançada! Não apareceu? Clique em mim.");
            return;
        }
        // Sem abrir o painel: a pessoa já está em outra coisa, e ele tomaria o teclado dela.
        estado(&app, "alerta");
        avisar(
            &app,
            "O texto mudou de lugar. Clique em mim para copiar o resultado.",
        );
    })
    .await
    .map_err(|e| e.to_string())
}

fn colar(app: &AppHandle, alvo: &Alvo, prompt: &str) -> bool {
    let Some(_vez) = Vez::pegar() else {
        return false;
    };
    // Copiar de novo prova que a mesma seleção continua ali: a janela pode ser a mesma com
    // outra aba, ou a pessoa pode ter continuado a digitar.
    let no_alvo = || {
        janela_da_frente() == alvo.janela
            && esperar_soltar(Duration::from_secs(2))
            && janela_da_frente() == alvo.janela
            && ler_selecao().is_ok_and(|texto| texto == alvo.texto)
    };
    // Antes do voo, para não atirar à toa; e depois, porque a pessoa pode ter clicado em outro
    // campo enquanto a flecha voava.
    if !no_alvo() {
        return false;
    }
    voar(app, alvo);
    let pronto = no_alvo() && trocar_por(app, alvo.janela, prompt);
    recolher(app);
    pronto
}

/// Cola por cima da seleção e devolve o que a pessoa tinha copiado.
fn trocar_por(app: &AppHandle, janela: i64, prompt: &str) -> bool {
    let Some(guardado) = transferencia::guardar() else {
        return false;
    };
    let escreveu = transferencia::escrever_texto(prompt);
    let nosso = transferencia::numero();
    // Última conferência: guardar e escrever levam tempo, e a pessoa pode ter trocado de janela.
    let cola = escreveu && janela_da_frente() == janela && esperar_soltar(Duration::ZERO);
    if cola {
        ctrl_mais(b'V');
        sleep(ESPERA_DA_BATIDA);
        recolher(app);
        sleep(ESPERA_DA_COLAGEM);
    }
    // Se a pessoa copiou algo nesse meio-tempo, vale o dela.
    if transferencia::numero() == nosso {
        transferencia::devolver(&guardado);
    }
    cola
}

// ---- Voo ----

#[derive(Clone, Serialize, Debug, PartialEq)]
struct Voo {
    /// Frações da largura e da altura da janela.
    de: (f64, f64),
    ate: (f64, f64),
    angulo: f64,
    ms: u64,
}

/// Área da tela que cobre o voo inteiro, com folga, e o caminho dentro dela.
fn planejar(
    de: (i32, i32),
    ate: (i32, i32),
    folga: i32,
) -> (PhysicalPosition<i32>, PhysicalSize<u32>, Voo) {
    let x = de.0.min(ate.0) - folga;
    let y = de.1.min(ate.1) - folga;
    let largura = (de.0 - ate.0).abs() + 2 * folga;
    let altura = (de.1 - ate.1).abs() + 2 * folga;
    let fracao = |(px, py): (i32, i32)| {
        (
            f64::from(px - x) / f64::from(largura),
            f64::from(py - y) / f64::from(altura),
        )
    };
    let voo = Voo {
        de: fracao(de),
        ate: fracao(ate),
        angulo: f64::from(ate.1 - de.1)
            .atan2(f64::from(ate.0 - de.0))
            .to_degrees(),
        ms: VOO_MS,
    };
    (
        PhysicalPosition::new(x, y),
        PhysicalSize::new(largura as u32, altura as u32),
        voo,
    )
}

/// Mostra o tiro na janela do balão, que já é transparente e atravessável: outra pesaria na
/// memória. É enfeite: se falhar, a colagem segue do mesmo jeito.
fn voar(app: &AppHandle, alvo: &Alvo) {
    let tentar = || -> tauri::Result<()> {
        let (Some(raposa), Some(janela)) = (
            app.get_webview_window(crate::JANELA),
            app.get_webview_window(JANELA_BALAO),
        ) else {
            return Ok(());
        };
        if !raposa.is_visible()? || !janela.is_visible()? {
            return Ok(());
        }
        let canto = raposa.outer_position()?;
        let lado = raposa.outer_size()?;
        let de = (
            canto.x + lado.width as i32 / 2,
            canto.y + lado.height as i32 / 2,
        );
        let folga = (FOLGA * raposa.scale_factor()?).round() as i32;
        let (posicao, tamanho, voo) = planejar(de, (alvo.x, alvo.y), folga);
        crate::balao::emprestar(app);
        janela.set_position(posicao)?;
        janela.set_size(tamanho)?;
        app.emit_to(crate::JANELA, "mascote:reacao", "flechada")?;
        // A página precisa receber o tamanho novo antes de desenhar.
        sleep(Duration::from_millis(60));
        janela.emit_to(JANELA_BALAO, "flecha:voar", voo)?;
        sleep(Duration::from_millis(VOO_MS));
        Ok(())
    };
    if let Err(erro) = tentar() {
        crate::registro::erro(format!("não foi possível mostrar a flecha: {erro}"));
    }
}

/// Volta ao tamanho do balão: grande e transparente por cima de tudo, ela pesaria à toa.
fn recolher(app: &AppHandle) {
    if let Err(erro) = crate::balao::retomar(app) {
        crate::registro::erro(format!("não foi possível recolher a flecha: {erro}"));
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn o_voo_cabe_na_janela_e_aponta_para_o_alvo() {
        let (posicao, tamanho, voo) = planejar((1_000, 800), (200, 800), 100);
        assert_eq!(posicao, PhysicalPosition::new(100, 700));
        assert_eq!(tamanho, PhysicalSize::new(1_000, 200));
        assert_eq!(voo.de, (0.9, 0.5));
        assert_eq!(voo.ate, (0.1, 0.5));
        assert_eq!(voo.angulo, 180.0);
    }

    #[test]
    fn alvo_em_cima_da_raposa_nao_divide_por_zero() {
        let (_, _, voo) = planejar((50, 50), (50, 50), 90);
        assert_eq!(voo.de, (0.5, 0.5));
        assert_eq!(voo.ate, voo.de);
    }

    #[test]
    fn cada_tecla_do_menu_tem_seu_atalho() {
        for (indice, (id, _)) in TECLAS.iter().enumerate() {
            assert_eq!(indice_de(id), Some(indice));
            assert_eq!(atalho(indice).is_none(), *id == "flechada-nenhuma");
        }
        assert_eq!(indice_de("outra"), None);
    }

    #[test]
    fn so_uma_flechada_por_vez() {
        let vez = Vez::pegar();
        assert!(vez.is_some());
        assert!(Vez::pegar().is_none());
        // A recusa não pode soltar a trava de quem está na vez.
        assert!(Vez::pegar().is_none());
        drop(vez);
        assert!(Vez::pegar().is_some());
    }
}
