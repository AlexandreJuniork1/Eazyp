//! Menu da Flechada: o que fazer com o texto selecionado. Aparece na janela do balão, que nunca
//! recebe foco: o cursor e a seleção continuam no programa da pessoa.

use std::sync::mpsc::{RecvTimeoutError, Sender, channel};
use std::sync::{Mutex, MutexGuard, PoisonError};
use std::time::{Duration, Instant};

use tauri::{AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Shortcut};

use crate::balao::JANELA_BALAO;
use crate::ia::Acao;
use crate::posicao;

/// Em pixels lógicos; o conteúdo está em Escolha.tsx.
const LARGURA: f64 = 240.0;
const ALTURA: f64 = 212.0;
const ESPERA: Duration = Duration::from_secs(12);

/// Só valem com o menu aberto. O Esc desiste.
const TECLAS: [(Code, Option<Acao>); 9] = [
    (Code::Digit1, Some(Acao::Prompt)),
    (Code::Digit2, Some(Acao::Corrigir)),
    (Code::Digit3, Some(Acao::Resumir)),
    (Code::Digit4, Some(Acao::Traduzir)),
    (Code::Numpad1, Some(Acao::Prompt)),
    (Code::Numpad2, Some(Acao::Corrigir)),
    (Code::Numpad3, Some(Acao::Resumir)),
    (Code::Numpad4, Some(Acao::Traduzir)),
    (Code::Escape, None),
];

/// Quem espera a escolha. Preenchido só com o menu aberto.
static RESPOSTA: Mutex<Option<Sender<Option<Acao>>>> = Mutex::new(None);

fn resposta() -> MutexGuard<'static, Option<Sender<Option<Acao>>>> {
    RESPOSTA.lock().unwrap_or_else(PoisonError::into_inner)
}

#[derive(Clone, serde::Serialize)]
struct Menu {
    x: f64,
    acima: bool,
}

/// Responde ao menu aberto; `None` desiste. Falso se não havia menu.
pub fn responder(acao: Option<Acao>) -> bool {
    resposta()
        .take()
        .is_some_and(|envia| envia.send(acao).is_ok())
}

/// Tecla apertada com o menu aberto. Falso se ela não é do menu.
pub fn tecla(atalho: &Shortcut) -> bool {
    let Some((_, acao)) = TECLAS
        .iter()
        .find(|(codigo, _)| *atalho == Shortcut::new(None, *codigo))
    else {
        return false;
    };
    responder(*acao);
    true
}

/// Clique num item do menu.
#[tauri::command]
pub fn escolher_acao(acao: Option<Acao>) {
    responder(acao);
}

/// Pergunta o que fazer e espera. `None` se a pessoa desistiu, demorou ou saiu do texto, que é o
/// que `continua` responde. Não pode rodar na thread das janelas.
pub fn perguntar(app: &AppHandle, alvo: (i32, i32), continua: impl Fn() -> bool) -> Option<Acao> {
    let (envia, recebe) = channel();
    *resposta() = Some(envia);
    if let Err(erro) = abrir(app, alvo) {
        crate::registro::erro(format!("não foi possível abrir o menu da Flechada: {erro}"));
        fechar(app);
        // Sem menu, vale o que a Flechada sempre fez.
        return Some(Acao::Prompt);
    }
    for (codigo, _) in TECLAS {
        // Ocupada por outro programa: ainda dá para clicar.
        let _ = app.global_shortcut().register(Shortcut::new(None, codigo));
    }
    let inicio = Instant::now();
    let acao = loop {
        match recebe.recv_timeout(Duration::from_millis(100)) {
            Ok(acao) => break acao,
            Err(RecvTimeoutError::Timeout) if continua() && inicio.elapsed() < ESPERA => {}
            Err(_) => break None,
        }
    };
    // Primeiro as teclas: presas, ninguém conseguiria digitar 1, 2, 3 ou 4.
    for (codigo, _) in TECLAS {
        let _ = app
            .global_shortcut()
            .unregister(Shortcut::new(None, codigo));
    }
    fechar(app);
    acao
}

fn abrir(app: &AppHandle, alvo: (i32, i32)) -> tauri::Result<()> {
    let (Some(raposa), Some(janela)) = (
        app.get_webview_window(crate::JANELA),
        app.get_webview_window(JANELA_BALAO),
    ) else {
        return Err(tauri::Error::WindowNotFound);
    };
    let painel = app
        .get_webview_window(crate::painel::JANELA_PAINEL)
        .is_some_and(|painel| painel.is_visible().unwrap_or(false));
    // Escondida, ou com o painel por cima do lugar do menu: ele aparece junto do texto.
    let (canto, lado) = if raposa.is_visible()? && !painel {
        let (canto, lado) = (raposa.outer_position()?, raposa.outer_size()?);
        ((canto.x, canto.y), (lado.width, lado.height))
    } else {
        (alvo, (0, 0))
    };
    let monitor = app
        .monitor_from_point(f64::from(canto.0), f64::from(canto.1))?
        .or(raposa.current_monitor()?)
        .or(raposa.primary_monitor()?)
        .ok_or(tauri::Error::WindowNotFound)?;
    let escala = monitor.scale_factor();
    let area = monitor.work_area();
    let ((x, y), acima, meio) = posicao::do_balao(
        canto,
        lado,
        (
            (LARGURA * escala).round() as u32,
            (ALTURA * escala).round() as u32,
        ),
        (area.position.x, area.position.y),
        (area.size.width, area.size.height),
    );
    crate::balao::emprestar(app);
    janela.set_position(PhysicalPosition::new(x, y))?;
    janela.set_size(LogicalSize::new(LARGURA, ALTURA))?;
    let menu = Menu {
        x: f64::from(meio) / escala,
        acima,
    };
    janela.emit_to(JANELA_BALAO, "flechada:menu", menu)?;
    // Só enquanto o menu está aberto: no resto do tempo os cliques atravessam.
    janela.set_ignore_cursor_events(false)
}

fn fechar(app: &AppHandle) {
    *resposta() = None;
    let tentar = || -> tauri::Result<()> {
        if let Some(janela) = app.get_webview_window(JANELA_BALAO) {
            janela.set_ignore_cursor_events(true)?;
            janela.emit_to(JANELA_BALAO, "flechada:menu", ())?;
        }
        crate::balao::retomar(app)
    };
    if let Err(erro) = tentar() {
        crate::registro::erro(format!(
            "não foi possível fechar o menu da Flechada: {erro}"
        ));
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn a_tecla_responde_ao_menu_uma_vez_e_so_com_ele_aberto() {
        let dois = Shortcut::new(None, Code::Digit2);
        let (envia, recebe) = channel();
        *resposta() = Some(envia);
        assert!(!tecla(&Shortcut::new(None, Code::KeyQ)));
        assert!(tecla(&dois));
        assert_eq!(recebe.try_recv(), Ok(Some(Acao::Corrigir)));
        assert!(!responder(None));
        // Atrasada, com o menu já fechado, ainda é do menu: não pode disparar outra flechada.
        assert!(tecla(&dois));
    }
}
