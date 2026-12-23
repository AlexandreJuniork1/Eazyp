//! Tamanho do mascote: limites, gravação em disco e redimensionamento.

use std::fs;
use std::path::PathBuf;

use tauri::{AppHandle, Manager, PhysicalPosition, PhysicalSize};

pub const PEQUENO: f64 = 64.0;
pub const PADRAO: f64 = 88.0;
pub const GRANDE: f64 = 128.0;
pub const ENORME: f64 = 168.0;
const MINIMO: f64 = 56.0;
const MAXIMO: f64 = 192.0;
/// Quanto cada passo da roda do mouse altera o lado, em pixels lógicos.
const PASSO: f64 = 8.0;

/// Mantém o lado dentro dos limites; valores inválidos voltam ao padrão.
pub fn limitar(lado: f64) -> f64 {
    if lado.is_finite() {
        lado.clamp(MINIMO, MAXIMO)
    } else {
        PADRAO
    }
}

fn arquivo(app: &AppHandle) -> Option<PathBuf> {
    app.path()
        .app_config_dir()
        .ok()
        .map(|pasta| pasta.join("tamanho.txt"))
}

/// Lê o último tamanho escolhido.
pub fn carregar(app: &AppHandle) -> f64 {
    arquivo(app)
        .and_then(|caminho| fs::read_to_string(caminho).ok())
        .and_then(|texto| texto.trim().parse().ok())
        .map_or(PADRAO, limitar)
}

fn gravar(app: &AppHandle, lado: f64) {
    let Some(caminho) = arquivo(app) else {
        return;
    };
    let resultado = caminho
        .parent()
        .map_or(Ok(()), fs::create_dir_all)
        .and_then(|()| fs::write(&caminho, lado.to_string()));
    if let Err(erro) = resultado {
        crate::registro::erro(format!("não foi possível gravar o tamanho: {erro}"));
    }
}

/// Redimensiona mantendo o canto inferior direito no lugar e grava a escolha.
pub fn aplicar(app: &AppHandle, lado: f64) -> tauri::Result<()> {
    let Some(janela) = app.get_webview_window(crate::JANELA) else {
        return Ok(());
    };
    let lado = limitar(lado);
    let novo = (lado * janela.scale_factor()?).round() as i32;
    let posicao = janela.outer_position()?;
    let atual = janela.outer_size()?;
    janela.set_size(PhysicalSize::new(novo, novo))?;
    let mut destino = (
        posicao.x + atual.width as i32 - novo,
        posicao.y + atual.height as i32 - novo,
    );
    // Perto do topo ou da esquerda, crescer empurraria a raposa para fora: segura na área útil.
    if let Some(monitor) = janela.current_monitor()?.or(janela.primary_monitor()?) {
        let area = monitor.work_area();
        destino = crate::posicao::dentro(
            destino,
            (novo as u32, novo as u32),
            (area.position.x, area.position.y),
            (area.size.width, area.size.height),
        );
    }
    janela.set_position(PhysicalPosition::new(destino.0, destino.1))?;
    gravar(app, lado);
    Ok(())
}

/// Chamado pela interface quando a roda do mouse gira sobre a raposa.
#[tauri::command]
pub fn ajustar_tamanho(app: AppHandle, passos: i32) -> Result<(), String> {
    let Some(janela) = app.get_webview_window(crate::JANELA) else {
        return Ok(());
    };
    let escala = janela.scale_factor().map_err(|e| e.to_string())?;
    let largura = janela.inner_size().map_err(|e| e.to_string())?.width;
    let lado = f64::from(largura) / escala + f64::from(passos.clamp(-4, 4)) * PASSO;
    aplicar(&app, lado).map_err(|e| e.to_string())
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn mantem_o_tamanho_dentro_dos_limites() {
        assert_eq!(limitar(10.0), MINIMO);
        assert_eq!(limitar(999.0), MAXIMO);
        assert_eq!(limitar(96.0), 96.0);
        assert_eq!(limitar(f64::NAN), PADRAO);
    }
}
