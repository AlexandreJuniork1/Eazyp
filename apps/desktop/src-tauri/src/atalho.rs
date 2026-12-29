//! Atalhos de teclado: o que abre o campo de qualquer lugar do Windows e a tecla da Flechada.

use tauri::{AppHandle, Manager};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

/// Ctrl+Shift+Espaço. Ctrl+Alt ficou de fora: é o AltGr do teclado brasileiro.
fn tecla() -> Shortcut {
    Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::Space)
}

/// Liga o atalho. Se outro programa já usa a tecla, o app abre normalmente sem ele.
pub fn registrar(app: &AppHandle) {
    let plugin = tauri_plugin_global_shortcut::Builder::new()
        .with_handler(|app, atalho, evento| {
            // Só ao apertar: soltar a tecla também avisa e desfaria o que acabou de fazer.
            if evento.state() == ShortcutState::Pressed {
                if atalho == &tecla() {
                    usar(app);
                } else if !crate::escolha::tecla(atalho) {
                    crate::flechada::disparar(app);
                }
            }
        })
        .build();
    let resultado = app
        .plugin(plugin)
        .map_err(|e| e.to_string())
        .and_then(|()| {
            app.global_shortcut()
                .register(tecla())
                .map_err(|e| e.to_string())
        });
    if let Err(erro) = resultado {
        crate::registro::erro(format!("não foi possível ligar o atalho: {erro}"));
    }
}

/// Com o campo em uso, fecha; em qualquer outro caso, mostra a raposa e o campo.
fn usar(app: &AppHandle) {
    let painel = app.get_webview_window(crate::painel::JANELA_PAINEL);
    if let Some(painel) = &painel
        && painel.is_visible().unwrap_or(false)
        && painel.is_focused().unwrap_or(false)
    {
        let _ = crate::painel::esconder(app);
        return;
    }
    if let Some(raposa) = app.get_webview_window(crate::JANELA) {
        let _ = raposa.show();
    }
    if let Err(erro) = crate::painel::abrir(app) {
        crate::registro::erro(format!("não foi possível abrir o painel: {erro}"));
    }
}
