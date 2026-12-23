//! Ícone na bandeja do sistema e seu menu.

use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{App, AppHandle};

use crate::posicao::Canto;
use crate::tamanho;

/// Cria o ícone da bandeja. É por ele que o mascote volta depois de oculto.
pub fn criar(app: &App) -> tauri::Result<()> {
    let item = |id: &str, texto: &str| MenuItem::with_id(app, id, texto, true, None::<&str>);

    let alternar = item("alternar", "Mostrar ou ocultar")?;
    let abrir_painel = item("painel", "Abrir painel (Ctrl+Shift+Espaço)")?;
    let posicao = Submenu::with_items(
        app,
        "Posição",
        true,
        &[
            &item("canto-se", "Superior esquerdo")?,
            &item("canto-sd", "Superior direito")?,
            &item("canto-ie", "Inferior esquerdo")?,
            &item("canto-id", "Inferior direito")?,
        ],
    )?;
    let tamanhos = Submenu::with_items(
        app,
        "Tamanho",
        true,
        &[
            &item("tam-p", "Pequeno")?,
            &item("tam-m", "Médio")?,
            &item("tam-g", "Grande")?,
            &item("tam-e", "Enorme")?,
        ],
    )?;
    let falas = CheckMenuItem::with_id(
        app,
        "falas",
        "Falas da raposa",
        true,
        crate::balao::ligado(),
        None::<&str>,
    )?;
    let separador = PredefinedMenuItem::separator(app)?;
    let sair = item("sair", "Sair")?;
    let menu = Menu::with_items(
        app,
        &[
            &abrir_painel,
            &alternar,
            &posicao,
            &tamanhos,
            &falas,
            &separador,
            &sair,
        ],
    )?;

    // Só em desenvolvimento: permite ver cada expressão antes de existir a IA.
    #[cfg(debug_assertions)]
    {
        let estados = Submenu::new(app, "Testar estado", true)?;
        for nome in [
            "neutro",
            "focado",
            "pensando",
            "processando",
            "concluido",
            "alerta",
            "erro",
            "dormindo",
        ] {
            estados.append(&item(&format!("estado-{nome}"), nome)?)?;
        }
        menu.insert(&estados, 5)?;
    }

    let mut bandeja = TrayIconBuilder::new()
        .tooltip("Eazyp")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, evento| tratar_menu(app, evento.id().as_ref()))
        .on_tray_icon_event(|icone, evento| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = evento
            {
                crate::alternar_mascote(icone.app_handle());
            }
        });
    if let Some(imagem) = app.default_window_icon() {
        bandeja = bandeja.icon(imagem.clone());
    }
    bandeja.build(app)?;
    Ok(())
}

fn redimensionar(app: &AppHandle, lado: f64) {
    if let Err(erro) = tamanho::aplicar(app, lado) {
        crate::registro::erro(format!("não foi possível redimensionar o mascote: {erro}"));
    }
}

fn tratar_menu(app: &AppHandle, id: &str) {
    match id {
        "painel" => {
            if let Err(erro) = crate::painel::abrir(app) {
                crate::registro::erro(format!("não foi possível abrir o painel: {erro}"));
            }
        }
        "alternar" => crate::alternar_mascote(app),
        "falas" => crate::balao::alternar(app),
        "canto-se" => crate::mover_para(app, Canto::SuperiorEsquerdo),
        "canto-sd" => crate::mover_para(app, Canto::SuperiorDireito),
        "canto-ie" => crate::mover_para(app, Canto::InferiorEsquerdo),
        "canto-id" => crate::mover_para(app, Canto::InferiorDireito),
        "tam-p" => redimensionar(app, tamanho::PEQUENO),
        "tam-m" => redimensionar(app, tamanho::PADRAO),
        "tam-g" => redimensionar(app, tamanho::GRANDE),
        "tam-e" => redimensionar(app, tamanho::ENORME),
        "sair" => app.exit(0),
        #[cfg(debug_assertions)]
        outro => {
            if let Some(estado) = outro.strip_prefix("estado-") {
                use tauri::Emitter;
                let _ = app.emit("mascote:estado", estado);
            }
        }
        #[cfg(not(debug_assertions))]
        _ => {}
    }
}
