mod bandeja;
mod ia;
mod painel;
mod posicao;
mod tamanho;

use tauri::{AppHandle, Manager, PhysicalPosition, WindowEvent};

use posicao::Canto;

const JANELA: &str = "mascote";
const MARGEM: f64 = 16.0;

/// Mostra o mascote se estiver oculto, e o oculta se estiver visível.
pub(crate) fn alternar_mascote(app: &AppHandle) {
    let Some(janela) = app.get_webview_window(JANELA) else {
        return;
    };
    let resultado = if janela.is_visible().unwrap_or(false) {
        // O painel não fica sozinho na tela quando a raposa é escondida.
        if let Some(painel) = app.get_webview_window(painel::JANELA_PAINEL) {
            let _ = painel.hide();
        }
        janela.hide()
    } else {
        janela.show()
    };
    if let Err(erro) = resultado {
        eprintln!("não foi possível alternar o mascote: {erro}");
    }
}

/// Move o mascote para um canto da área útil (sem a barra de tarefas) do monitor atual.
pub(crate) fn mover_para(app: &AppHandle, canto: Canto) {
    let Some(janela) = app.get_webview_window(JANELA) else {
        return;
    };
    let mover = || -> tauri::Result<()> {
        let Some(monitor) = janela.current_monitor()?.or(janela.primary_monitor()?) else {
            return Ok(());
        };
        let area = monitor.work_area();
        let tamanho = janela.outer_size()?;
        let (x, y) = posicao::no_canto(
            canto,
            (area.position.x, area.position.y),
            (area.size.width, area.size.height),
            (tamanho.width, tamanho.height),
            (MARGEM * monitor.scale_factor()).round() as i32,
        );
        janela.set_position(PhysicalPosition::new(x, y))?;
        janela.show()
    };
    if let Err(erro) = mover() {
        eprintln!("não foi possível posicionar o mascote: {erro}");
    }
}

/// Inicializa o aplicativo desktop: mascote no canto inferior direito e ícone na bandeja.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Uma segunda execução apenas traz o mascote já aberto, sem duplicar.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _pasta| {
            if let Some(janela) = app.get_webview_window(JANELA) {
                let _ = janela.show();
            }
            // Quem abre o programa de novo quer usar: mostra o painel.
            let _ = painel::abrir(app);
        }))
        .invoke_handler(tauri::generate_handler![
            tamanho::ajustar_tamanho,
            painel::alternar_painel,
            painel::ajustar_painel,
            ia::salvar_chave,
            ia::remover_chave,
            ia::tem_chave,
            ia::melhorar,
            ia::abrir_site
        ])
        .setup(|app| {
            bandeja::criar(app)?;
            tamanho::aplicar(app.handle(), tamanho::carregar(app.handle()))?;
            mover_para(app.handle(), Canto::InferiorDireito);
            // No primeiro uso o painel já abre, com o passo a passo da chave.
            if ia::primeiro_uso() {
                // Uma falha aqui não pode impedir o app de abrir.
                if let Err(erro) = painel::abrir(app.handle()) {
                    eprintln!("não foi possível abrir o painel: {erro}");
                }
            }
            Ok(())
        })
        // Alt+F4 oculta o mascote; para encerrar, use "Sair" na bandeja.
        .on_window_event(|janela, evento| {
            // O campo segue a raposa para onde ela for arrastada.
            if let WindowEvent::Moved(_) = evento
                && janela.label() == JANELA
            {
                painel::acompanhar(janela.app_handle());
            }
            if let WindowEvent::CloseRequested { api, .. } = evento {
                api.prevent_close();
                let _ = janela.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("falha ao iniciar o Eazyp");
}
