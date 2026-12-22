//! Balão de fala: janela própria, sempre aberta e vazia, que não recebe foco nem cliques.

use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};

use tauri::{AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition};

use crate::posicao;

pub const JANELA_BALAO: &str = "balao";
/// Os mesmos de tauri.conf.json, em pixels lógicos.
const LARGURA: f64 = 240.0;
const ALTURA: f64 = 84.0;
/// A pessoa pode silenciar as falas pela bandeja.
static LIGADO: AtomicBool = AtomicBool::new(true);
/// Há um balão na tela (ou acabou de sair); evita avisar a janela a cada pixel arrastado.
static FALANDO: AtomicBool = AtomicBool::new(false);

#[derive(Clone, serde::Serialize)]
struct Fala {
    texto: String,
    /// Onde está a raposa, a partir da esquerda do balão, em pixels lógicos.
    x: f64,
    acima: bool,
}

fn arquivo(app: &AppHandle) -> Option<PathBuf> {
    app.path()
        .app_config_dir()
        .ok()
        .map(|pasta| pasta.join("falas.txt"))
}

/// Lê a escolha gravada e abre a janela do balão, já atravessável pelo mouse.
pub fn preparar(app: &AppHandle) {
    let silenciada = arquivo(app)
        .and_then(|caminho| fs::read_to_string(caminho).ok())
        .is_some_and(|texto| texto.trim() == "0");
    LIGADO.store(!silenciada, Ordering::SeqCst);
    let Some(janela) = app.get_webview_window(JANELA_BALAO) else {
        return;
    };
    // Só é mostrada se os cliques atravessarem: senão viraria uma área morta na tela.
    // É mostrada uma única vez; depois muda apenas o conteúdo, para nunca tomar o foco.
    if let Err(erro) = janela
        .set_ignore_cursor_events(true)
        .and_then(|()| janela.show())
    {
        eprintln!("não foi possível preparar o balão: {erro}");
    }
}

pub fn ligado() -> bool {
    LIGADO.load(Ordering::SeqCst)
}

/// Liga ou silencia as falas e grava a escolha.
pub fn alternar(app: &AppHandle) {
    let novo = !LIGADO.fetch_xor(true, Ordering::SeqCst);
    if !novo {
        calar(app);
    }
    let Some(caminho) = arquivo(app) else {
        return;
    };
    let resultado = caminho
        .parent()
        .map_or(Ok(()), fs::create_dir_all)
        .and_then(|()| fs::write(&caminho, if novo { "1" } else { "0" }));
    if let Err(erro) = resultado {
        eprintln!("não foi possível gravar as falas: {erro}");
    }
}

/// Some com o balão que estiver na tela.
pub fn calar(app: &AppHandle) {
    if FALANDO.swap(false, Ordering::SeqCst)
        && let Err(erro) = app.emit_to(JANELA_BALAO, "balao:calar", ())
    {
        eprintln!("não foi possível calar o balão: {erro}");
    }
}

/// Mostra uma frase perto da raposa. Falso quando é melhor não falar: silenciada,
/// raposa escondida ou balão por cima do painel.
#[tauri::command]
pub fn falar(app: AppHandle, texto: String) -> Result<bool, String> {
    mostrar(&app, texto).map_err(|e| e.to_string())
}

fn mostrar(app: &AppHandle, texto: String) -> tauri::Result<bool> {
    let (Some(mascote), Some(balao)) = (
        app.get_webview_window(crate::JANELA),
        app.get_webview_window(JANELA_BALAO),
    ) else {
        return Ok(false);
    };
    if !ligado() || !mascote.is_visible()? || !balao.is_visible()? {
        return Ok(false);
    }
    let Some(monitor) = mascote.current_monitor()?.or(mascote.primary_monitor()?) else {
        return Ok(false);
    };
    let escala = monitor.scale_factor();
    let area = monitor.work_area();
    let posicao_mascote = mascote.outer_position()?;
    let tamanho_mascote = mascote.outer_size()?;
    let tamanho = (
        (LARGURA * escala).round() as u32,
        (ALTURA * escala).round() as u32,
    );
    let ((x, y), acima, raposa) = posicao::do_balao(
        (posicao_mascote.x, posicao_mascote.y),
        (tamanho_mascote.width, tamanho_mascote.height),
        tamanho,
        (area.position.x, area.position.y),
        (area.size.width, area.size.height),
    );
    if let Some(painel) = app.get_webview_window(crate::painel::JANELA_PAINEL)
        && painel.is_visible()?
    {
        let onde = painel.outer_position()?;
        let medida = painel.outer_size()?;
        let painel = ((onde.x, onde.y), (medida.width, medida.height));
        if posicao::cruza(((x, y), tamanho), painel) {
            return Ok(false);
        }
    }
    balao.set_position(PhysicalPosition::new(x, y))?;
    balao.set_size(LogicalSize::new(LARGURA, ALTURA))?;
    let fala = Fala {
        texto,
        x: f64::from(raposa) / escala,
        acima,
    };
    balao.emit_to(JANELA_BALAO, "balao:fala", fala)?;
    FALANDO.store(true, Ordering::SeqCst);
    Ok(true)
}
