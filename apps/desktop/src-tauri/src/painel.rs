//! Janela do painel de prompts: abre ao lado da raposa.

use std::sync::{Mutex, PoisonError};

use tauri::{AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, WebviewWindow};

pub const JANELA_PAINEL: &str = "painel";
const MARGEM: f64 = 8.0;
const LARGURA: f64 = 360.0;
/// Só o campo. A interface informa a altura real do conteúdo.
const ALTURA_MINIMA: f64 = 48.0;
/// Daqui para cima o conteúdo rola dentro do painel.
const ALTURA_MAXIMA: f64 = 520.0;
/// (posição desejada, posição aplicada) da última mudança de altura.
static LUGAR: Mutex<Option<(Ponto, Ponto)>> = Mutex::new(None);
type Ponto = (i32, i32);

/// Mostra o painel ao lado do mascote, dentro da área útil do mesmo monitor.
pub fn abrir(app: &AppHandle) -> tauri::Result<()> {
    let Some(painel) = app.get_webview_window(JANELA_PAINEL) else {
        return Ok(());
    };
    // Abrir o painel no meio de um recorte desiste dele: a seleção cobriria o campo.
    crate::recorte::concluir_recorte(None);
    posicionar(app)?;
    // O painel tem prioridade: nada de balão por cima dele.
    crate::balao::calar(app);
    crate::memoria::descansar(app, JANELA_PAINEL, false);
    painel.show()?;
    painel.set_focus()?;
    // Leva o cursor para o campo, para já sair digitando.
    painel.emit("painel:aberto", ())
}

/// Esconde o painel e o põe para descansar. Todo caminho que fecha o painel passa por aqui.
pub fn esconder(app: &AppHandle) -> tauri::Result<()> {
    if let Some(painel) = app.get_webview_window(JANELA_PAINEL) {
        painel.hide()?;
        crate::memoria::descansar(app, JANELA_PAINEL, true);
    }
    Ok(())
}

#[tauri::command]
pub fn esconder_painel(app: AppHandle) -> Result<(), String> {
    esconder(&app).map_err(|e| e.to_string())
}

/// Chamado pela interface quando a Flechada precisa de uma decisão da pessoa.
#[tauri::command]
pub fn mostrar_painel(app: AppHandle) -> Result<(), String> {
    abrir(&app).map_err(|e| e.to_string())
}

/// Coloca o painel ao lado da raposa.
fn posicionar(app: &AppHandle) -> tauri::Result<()> {
    let (Some(mascote), Some(painel)) = (
        app.get_webview_window(crate::JANELA),
        app.get_webview_window(JANELA_PAINEL),
    ) else {
        return Ok(());
    };
    if let Some(monitor) = mascote.current_monitor()?.or(mascote.primary_monitor()?) {
        let area = monitor.work_area();
        let posicao = mascote.outer_position()?;
        let tamanho_mascote = mascote.outer_size()?;
        let tamanho = painel.outer_size()?;
        let (x, y) = crate::posicao::ao_lado(
            (posicao.x, posicao.y),
            (tamanho_mascote.width, tamanho_mascote.height),
            (tamanho.width, tamanho.height),
            (area.position.x, area.position.y),
            (area.size.width, area.size.height),
            (MARGEM * monitor.scale_factor()).round() as i32,
        );
        painel.set_position(PhysicalPosition::new(x, y))?;
        // Reposicionado ao lado da raposa: o lugar lembrado deixa de valer.
        *LUGAR.lock().unwrap_or_else(PoisonError::into_inner) = None;
    }
    Ok(())
}

/// Leva o painel aberto junto quando a raposa é arrastada ou muda de tamanho.
pub fn acompanhar(app: &AppHandle) {
    let aberto = app
        .get_webview_window(JANELA_PAINEL)
        .is_some_and(|painel| painel.is_visible().unwrap_or(false));
    if aberto && let Err(erro) = posicionar(app) {
        crate::registro::erro(format!("não foi possível mover o painel: {erro}"));
    }
}

/// Dá ao painel a altura do conteúdo, sem tirá-lo do lugar nem deixá-lo sair da tela.
#[tauri::command]
pub fn ajustar_painel(app: AppHandle, altura: f64) -> Result<(), String> {
    let Some(painel) = app.get_webview_window(JANELA_PAINEL) else {
        return Ok(());
    };
    if !altura.is_finite() {
        return Ok(());
    }
    redimensionar(&painel, altura).map_err(|e| e.to_string())
}

fn redimensionar(painel: &WebviewWindow, altura: f64) -> tauri::Result<()> {
    let mut altura = altura.clamp(ALTURA_MINIMA, ALTURA_MAXIMA);
    let Some(monitor) = painel.current_monitor()?.or(painel.primary_monitor()?) else {
        return painel.set_size(LogicalSize::new(LARGURA, altura));
    };
    let escala = monitor.scale_factor();
    let area = monitor.work_area();
    altura = altura.min(f64::from(area.size.height) / escala);
    let posicao = painel.outer_position()?;
    let atual = painel.outer_size()?;
    painel.set_size(LogicalSize::new(LARGURA, altura))?;
    let mut lugar = LUGAR.lock().unwrap_or_else(PoisonError::into_inner);
    let queria = crate::posicao::desejada((posicao.x, posicao.y), *lugar);
    let (x, y) = crate::posicao::dentro(
        queria,
        (atual.width, (altura * escala).round() as u32),
        (area.position.x, area.position.y),
        (area.size.width, area.size.height),
    );
    *lugar = Some((queria, (x, y)));
    painel.set_position(PhysicalPosition::new(x, y))
}

/// Chamado pelo clique na raposa: abre o painel, ou fecha se já estiver aberto.
#[tauri::command]
pub fn alternar_painel(app: AppHandle) -> Result<(), String> {
    let Some(painel) = app.get_webview_window(JANELA_PAINEL) else {
        return Ok(());
    };
    let resultado = if painel.is_visible().map_err(|e| e.to_string())? {
        esconder(&app)
    } else {
        abrir(&app)
    };
    resultado.map_err(|e| e.to_string())
}
