/// Inicializa o aplicativo desktop. Os recursos nativos entram a partir da Fase 2.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("falha ao iniciar o Eazyp");
}
