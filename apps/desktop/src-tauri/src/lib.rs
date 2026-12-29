//! Eazyp: uma raposa na área de trabalho abre um campo que transforma um pedido curto em um
//! prompt completo. Aqui ficam a inicialização, os comandos e os eventos das janelas.

mod atalho;
mod atualizacao;
mod balao;
mod bandeja;
mod escolha;
mod flechada;
mod ia;
mod lugar;
mod memoria;
mod painel;
mod posicao;
mod recorte;
mod registro;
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
        let _ = painel::esconder(app);
        balao::calar(app);
        janela.hide()
    } else {
        janela.show()
    };
    if let Err(erro) = resultado {
        registro::erro(format!("não foi possível alternar o mascote: {erro}"));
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
        registro::erro(format!("não foi possível posicionar o mascote: {erro}"));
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
            balao::falar,
            painel::alternar_painel,
            painel::ajustar_painel,
            painel::mostrar_painel,
            painel::esconder_painel,
            flechada::colar_flechada,
            escolha::escolher_acao,
            flechada::teclas_da_flechada,
            flechada::escolher_tecla,
            recorte::recortar,
            recorte::concluir_recorte,
            atualizacao::atualizar_agora,
            atualizacao::estado_da_atualizacao,
            ia::salvar_chave,
            ia::remover_chave,
            ia::tem_chave,
            ia::melhorar,
            ia::abrir_site,
            ia::abrir_ia,
            ia::cancelar
        ])
        .setup(|app| {
            // Primeiro de tudo, para as falhas seguintes ficarem registradas.
            registro::definir(app.handle());
            // Antes do painel do primeiro uso, para o balão nunca tomar o lugar dele.
            balao::preparar(app.handle());
            flechada::carregar(app.handle());
            bandeja::criar(app)?;
            // Lido antes de redimensionar, que já move a janela.
            let salvo = lugar::carregar(app.handle());
            // Falhar no tamanho não pode impedir o app de abrir.
            if let Err(erro) = tamanho::aplicar(app.handle(), tamanho::carregar(app.handle())) {
                registro::erro(format!("não foi possível aplicar o tamanho: {erro}"));
            }
            let restaurada = salvo
                .is_some_and(|posicao| lugar::restaurar(app.handle(), posicao).unwrap_or(false));
            if !restaurada {
                mover_para(app.handle(), Canto::InferiorDireito);
            }
            atalho::registrar(app.handle());
            flechada::iniciar(app.handle());
            atualizacao::iniciar(app.handle());
            // As duas começam vazias ou escondidas; o painel acorda ao abrir.
            memoria::descansar(app.handle(), balao::JANELA_BALAO, true);
            memoria::descansar(app.handle(), painel::JANELA_PAINEL, true);
            // No primeiro uso o painel já abre, com o passo a passo da chave.
            if ia::primeiro_uso() {
                // Uma falha aqui não pode impedir o app de abrir.
                if let Err(erro) = painel::abrir(app.handle()) {
                    registro::erro(format!("não foi possível abrir o painel: {erro}"));
                }
            }
            Ok(())
        })
        // Alt+F4 oculta o mascote; para encerrar, use "Sair" na bandeja.
        .on_window_event(|janela, evento| {
            // O campo segue a raposa para onde ela for arrastada.
            if let WindowEvent::Moved(posicao) = evento
                && janela.label() == JANELA
            {
                lugar::lembrar(janela.app_handle(), posicao.x, posicao.y);
                balao::calar(janela.app_handle());
                painel::acompanhar(janela.app_handle());
            }
            if let WindowEvent::CloseRequested { api, .. } = evento {
                api.prevent_close();
                if janela.label() == JANELA {
                    balao::calar(janela.app_handle());
                }
                if janela.label() == painel::JANELA_PAINEL {
                    let _ = painel::esconder(janela.app_handle());
                } else if janela.label() == recorte::JANELA_RECORTE {
                    recorte::concluir_recorte(None);
                } else {
                    let _ = janela.hide();
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("falha ao iniciar o Eazyp");
}
