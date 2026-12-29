//! Área de transferência do Windows: ler, escrever e devolver o que a pessoa tinha copiado.

use std::ptr::null_mut;
use std::time::Duration;

use windows_sys::Win32::Foundation::{GlobalFree, HANDLE};
use windows_sys::Win32::System::DataExchange::{
    CloseClipboard, EmptyClipboard, EnumClipboardFormats, GetClipboardData,
    GetClipboardFormatNameW, GetClipboardSequenceNumber, IsClipboardFormatAvailable, OpenClipboard,
    RegisterClipboardFormatW, SetClipboardData,
};
use windows_sys::Win32::System::Memory::{
    GMEM_MOVEABLE, GlobalAlloc, GlobalLock, GlobalSize, GlobalUnlock,
};

const TEXTO: u32 = 13; // CF_UNICODETEXT
/// Com este formato presente, o texto não entra no histórico do Windows (Win+V).
const FORA_DO_HISTORICO: &str = "ExcludeClipboardContentFromMonitorProcessing";

/// O que estava copiado, em todos os formatos que são blocos de memória.
pub struct Guardado(Vec<(u32, Vec<u8>)>);

/// Garante o fechamento: aberta, ela trava o copiar e colar de todos os programas.
struct Aberta;

impl Aberta {
    /// Outro programa pode estar usando: tenta por até 300 ms.
    fn abrir() -> Option<Self> {
        for _ in 0..15 {
            // SAFETY: sem janela dona; o fechamento fica no `Drop`.
            if unsafe { OpenClipboard(null_mut()) } != 0 {
                return Some(Self);
            }
            std::thread::sleep(Duration::from_millis(20));
        }
        None
    }

    fn ler(&self, formato: u32) -> Option<Vec<u8>> {
        // SAFETY: a área está aberta; o bloco é do Windows e só é lido enquanto travado.
        unsafe {
            let bloco = GetClipboardData(formato);
            if bloco.is_null() {
                return None;
            }
            let origem = GlobalLock(bloco).cast::<u8>();
            if origem.is_null() {
                return None;
            }
            let dados = std::slice::from_raw_parts(origem, GlobalSize(bloco)).to_vec();
            GlobalUnlock(bloco);
            Some(dados)
        }
    }

    fn escrever(&self, formato: u32, dados: &[u8]) -> bool {
        // SAFETY: o bloco tem o tamanho dos dados; se for aceito, passa a ser do Windows.
        unsafe {
            let bloco = GlobalAlloc(GMEM_MOVEABLE, dados.len().max(1));
            if bloco.is_null() {
                return false;
            }
            let destino = GlobalLock(bloco).cast::<u8>();
            if destino.is_null() {
                GlobalFree(bloco);
                return false;
            }
            std::ptr::copy_nonoverlapping(dados.as_ptr(), destino, dados.len());
            GlobalUnlock(bloco);
            if SetClipboardData(formato, bloco as HANDLE).is_null() {
                GlobalFree(bloco);
                return false;
            }
            true
        }
    }
}

impl Drop for Aberta {
    fn drop(&mut self) {
        // SAFETY: só existe com a área aberta por esta thread.
        unsafe { CloseClipboard() };
    }
}

fn largo(texto: &str) -> Vec<u16> {
    texto.encode_utf16().chain([0]).collect()
}

fn bytes(texto: &str) -> Vec<u8> {
    largo(texto)
        .into_iter()
        .flat_map(u16::to_le_bytes)
        .collect()
}

fn texto_de(dados: &[u8]) -> String {
    let unidades: Vec<u16> = dados
        .as_chunks::<2>()
        .0
        .iter()
        .map(|par| u16::from_le_bytes(*par))
        .take_while(|&unidade| unidade != 0)
        .collect();
    String::from_utf16_lossy(&unidades)
}

/// Só blocos de memória podem ser copiados byte a byte. Os demais são objetos gráficos (a imagem
/// também vem em DIB) ou ponteiros internos do OLE, que não valem depois.
fn copiavel(formato: u32) -> bool {
    if matches!(formato, 2 | 3 | 9 | 14 | 0x80..=0x8E | 0x200..=0x3FF) {
        return false;
    }
    let mut nome = [0u16; 64];
    // SAFETY: o tamanho informado é o do vetor.
    let tamanho = unsafe { GetClipboardFormatNameW(formato, nome.as_mut_ptr(), 64) };
    let nome = String::from_utf16_lossy(&nome[..tamanho.max(0) as usize]);
    nome != "DataObject" && nome != "Ole Private Data"
}

/// Muda a cada cópia feita por qualquer programa.
pub fn numero() -> u32 {
    // SAFETY: chamada sem argumentos.
    unsafe { GetClipboardSequenceNumber() }
}

/// `None` se não der para guardar nada do que está lá: melhor não atirar do que perder a cópia.
pub fn guardar() -> Option<Guardado> {
    let area = Aberta::abrir()?;
    let mut itens = Vec::new();
    let mut formato = 0;
    let mut havia = false;
    loop {
        // SAFETY: a área está aberta.
        formato = unsafe { EnumClipboardFormats(formato) };
        if formato == 0 {
            return (!havia || !itens.is_empty()).then_some(Guardado(itens));
        }
        havia = true;
        if copiavel(formato)
            && let Some(dados) = area.ler(formato)
        {
            itens.push((formato, dados));
        }
    }
}

pub fn ler_texto() -> Option<String> {
    Aberta::abrir()?.ler(TEXTO).map(|dados| texto_de(&dados))
}

/// Sem nada selecionado, editores de código copiam a linha inteira e avisam disso num formato
/// próprio. O Visual Studio usa um só para isso; o VS Code escreve nos dados do navegador dele.
pub fn linha_sem_selecao() -> bool {
    // SAFETY: os nomes terminam em zero.
    let formato = |nome: &str| unsafe { RegisterClipboardFormatW(largo(nome).as_ptr()) };
    let visual_studio = formato("VisualStudioEditorOperationsLineCutCopyClipboardTag");
    // SAFETY: só consulta.
    if unsafe { IsClipboardFormatAvailable(visual_studio) } != 0 {
        return true;
    }
    Aberta::abrir()
        .and_then(|area| area.ler(formato("Chromium Web Custom MIME Data Format")))
        .is_some_and(|dados| marca_de_linha(&dados))
}

/// Células copiadas do Excel (e de quem segue os formatos dele), e não texto dentro de uma.
pub fn celula_de_planilha() -> bool {
    ["XML Spreadsheet", "Biff8", "Biff12"].iter().any(|nome| {
        // SAFETY: o nome termina em zero, e a segunda chamada só consulta.
        unsafe { IsClipboardFormatAvailable(RegisterClipboardFormatW(largo(nome).as_ptr())) != 0 }
    })
}

fn marca_de_linha(dados: &[u8]) -> bool {
    let marca: Vec<u8> = "\"isFromEmptySelection\":true"
        .encode_utf16()
        .flat_map(u16::to_le_bytes)
        .collect();
    dados.windows(marca.len()).any(|trecho| trecho == marca)
}

fn substituir(itens: &[(u32, Vec<u8>)]) -> bool {
    let Some(area) = Aberta::abrir() else {
        return false;
    };
    // SAFETY: a área está aberta.
    if unsafe { EmptyClipboard() } == 0 {
        return false;
    }
    let mut tudo = true;
    for (formato, dados) in itens {
        tudo &= area.escrever(*formato, dados);
    }
    if !itens.is_empty() {
        // SAFETY: o nome termina em zero.
        let fora = unsafe { RegisterClipboardFormatW(largo(FORA_DO_HISTORICO).as_ptr()) };
        area.escrever(fora, &[0]);
    }
    tudo
}

/// Põe o texto, com as quebras de linha que os programas do Windows esperam.
pub fn escrever_texto(texto: &str) -> bool {
    let texto = texto.replace("\r\n", "\n").replace('\n', "\r\n");
    substituir(&[(TEXTO, bytes(&texto))])
}

pub fn devolver(guardado: &Guardado) {
    // Outro programa pode estar com a área aberta: insiste, porque aqui a cópia é da pessoa.
    if !(0..5).any(|_| substituir(&guardado.0)) {
        crate::registro::erro("não foi possível devolver tudo o que estava copiado");
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn o_texto_vai_e_volta_com_acento_e_emoji() {
        assert_eq!(texto_de(&bytes("ação 🏹")), "ação 🏹");
        assert_eq!(texto_de(&[]), "");
    }

    #[test]
    fn reconhece_a_linha_copiada_sem_selecao() {
        let dados = |valor: &str| bytes(&format!("{{\"isFromEmptySelection\":{valor}}}"));
        assert!(marca_de_linha(&dados("true")));
        assert!(!marca_de_linha(&dados("false")));
        assert!(!marca_de_linha(&[]));
    }

    #[test]
    fn objetos_graficos_nao_sao_copiados_como_memoria() {
        assert!(!copiavel(2)); // CF_BITMAP
        assert!(!copiavel(14)); // CF_ENHMETAFILE
        assert!(copiavel(TEXTO));
        assert!(copiavel(8)); // CF_DIB
        assert!(copiavel(15)); // CF_HDROP
    }
}
