//! Pede ao navegador interno para gastar menos memória nas janelas que estão paradas.

use tauri::{AppHandle, Manager};
use webview2_com::Microsoft::Web::WebView2::Win32::{
    COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW, COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL,
    ICoreWebView2_19,
};
use windows_core::Interface;

/// Põe a página para descansar ou a acorda. Descansando, ela continua recebendo eventos: é assim
/// que a Flechada gera o prompt com o painel escondido.
pub fn descansar(app: &AppHandle, janela: &str, parada: bool) {
    let Some(janela) = app.get_webview_window(janela) else {
        return;
    };
    let nivel = if parada {
        COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW
    } else {
        COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL
    };
    // É só economia: um WebView2 antigo, sem este recurso, segue funcionando como antes.
    let _ = janela.with_webview(move |pagina| {
        // SAFETY: o Tauri executa isto na thread da janela, com a página viva.
        let _ = unsafe {
            pagina
                .controller()
                .CoreWebView2()
                .and_then(|nucleo| nucleo.cast::<ICoreWebView2_19>())
                .and_then(|nucleo| nucleo.SetMemoryUsageTargetLevel(nivel))
        };
    });
}
