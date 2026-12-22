//! Janela do painel de prompts: abre ao lado da raposa.

use tauri::{AppHandle, LogicalSize, Manager, PhysicalPosition};

pub const JANELA_PAINEL: &str = "painel";
const MARGEM: f64 = 8.0;
const LARGURA: f64 = 340.0;
/// Só o pedido, os estilos e o botão.
const ALTURA_COMPACTA: f64 = 210.0;
/// Com o resultado ou a configuração.
const ALTURA_COMPLETA: f64 = 540.0;

/// Mostra o painel ao lado do mascote, dentro da área útil do mesmo monitor.
pub fn abrir(app: &AppHandle) -> tauri::Result<()> {
    let Some(painel) = app.get_webview_window(JANELA_PAINEL) else {
        return Ok(());
    };
    posicionar(app)?;
    painel.show()?;
    painel.set_focus()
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
    }
    Ok(())
}

/// Cresce ou encolhe o painel e o reposiciona, para não sair da tela.
#[tauri::command]
pub fn ajustar_painel(app: AppHandle, alto: bool) -> Result<(), String> {
    let Some(painel) = app.get_webview_window(JANELA_PAINEL) else {
        return Ok(());
    };
    let altura = if alto {
        ALTURA_COMPLETA
    } else {
        ALTURA_COMPACTA
    };
    painel
        .set_size(LogicalSize::new(LARGURA, altura))
        .and_then(|_| posicionar(&app))
        .map_err(|e| e.to_string())
}

/// Chamado pelo clique na raposa: abre o painel, ou fecha se já estiver aberto.
#[tauri::command]
pub fn alternar_painel(app: AppHandle) -> Result<(), String> {
    let Some(painel) = app.get_webview_window(JANELA_PAINEL) else {
        return Ok(());
    };
    let resultado = if painel.is_visible().map_err(|e| e.to_string())? {
        painel.hide()
    } else {
        abrir(&app)
    };
    resultado.map_err(|e| e.to_string())
}
