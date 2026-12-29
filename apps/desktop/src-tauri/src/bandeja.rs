//! Ícone na bandeja do sistema e seu menu.

use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{App, AppHandle, Manager, Wry};

use crate::posicao::Canto;
use crate::tamanho;

struct TeclasDaFlechada(Vec<CheckMenuItem<Wry>>);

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
    // Uma marcada por vez, como botões de rádio.
    let teclas = crate::flechada::TECLAS
        .iter()
        .enumerate()
        .map(|(indice, (id, nome))| {
            let marcada = indice == crate::flechada::tecla_atual();
            CheckMenuItem::with_id(app, *id, *nome, true, marcada, None::<&str>)
        })
        .collect::<tauri::Result<Vec<_>>>()?;
    let flechada = Submenu::new(app, "Tecla da Flechada", true)?;
    for tecla in &teclas {
        flechada.append(tecla)?;
    }
    app.manage(TeclasDaFlechada(teclas));
    let procurar = item("atualizar", "Procurar atualizações")?;
    let separador = PredefinedMenuItem::separator(app)?;
    let sair = item("sair", "Sair")?;
    let menu = Menu::with_items(
        app,
        &[
            &abrir_painel,
            &alternar,
            &posicao,
            &tamanhos,
            &flechada,
            &falas,
            &procurar,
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
        menu.insert(&estados, 7)?;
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

/// Marca no menu a tecla em uso, que também muda pelo painel.
pub fn marcar_tecla(app: &AppHandle) {
    for (indice, item) in app.state::<TeclasDaFlechada>().0.iter().enumerate() {
        let _ = item.set_checked(indice == crate::flechada::tecla_atual());
    }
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
        "atualizar" => crate::atualizacao::procurar_agora(app),
        "canto-se" => crate::mover_para(app, Canto::SuperiorEsquerdo),
        "canto-sd" => crate::mover_para(app, Canto::SuperiorDireito),
        "canto-ie" => crate::mover_para(app, Canto::InferiorEsquerdo),
        "canto-id" => crate::mover_para(app, Canto::InferiorDireito),
        "tam-p" => redimensionar(app, tamanho::PEQUENO),
        "tam-m" => redimensionar(app, tamanho::PADRAO),
        "tam-g" => redimensionar(app, tamanho::GRANDE),
        "tam-e" => redimensionar(app, tamanho::ENORME),
        "sair" => {
            let app = app.clone();
            std::thread::spawn(move || {
                // No meio de uma colagem, sair perderia o que a pessoa tinha copiado.
                for _ in 0..50 {
                    if !crate::flechada::em_uso() {
                        break;
                    }
                    std::thread::sleep(std::time::Duration::from_millis(100));
                }
                app.exit(0);
            });
        }
        tecla if tecla.starts_with("flechada-") => {
            if let Err(motivo) = crate::flechada::trocar_tecla(app, tecla) {
                crate::flechada::avisar(app, motivo);
            }
            // O Windows marca o item clicado; aqui vale a tecla que ficou de fato.
            marcar_tecla(app);
        }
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
