//! Lugar da raposa: grava em disco para ela reaparecer onde foi deixada.

use std::fs;
use std::path::PathBuf;
use std::sync::OnceLock;
use std::sync::mpsc::{self, Receiver, RecvTimeoutError, Sender};
use std::time::Duration;

use tauri::{AppHandle, Manager, PhysicalPosition};

/// Quanto a raposa precisa ficar parada para o lugar ser gravado.
const ESPERA: Duration = Duration::from_millis(500);
/// Canal da única thread que grava. Vazio se o sistema recusou criá-la.
static GRAVADOR: OnceLock<Option<Sender<Lugar>>> = OnceLock::new();
type Lugar = (PathBuf, i32, i32);

fn arquivo(app: &AppHandle) -> Option<PathBuf> {
    app.path()
        .app_config_dir()
        .ok()
        .map(|pasta| pasta.join("posicao.txt"))
}

/// Lê o texto "x,y" gravado.
fn interpretar(texto: &str) -> Option<(i32, i32)> {
    let (x, y) = texto.trim().split_once(',')?;
    Some((x.parse().ok()?, y.parse().ok()?))
}

/// Grava o lugar depois que o arrasto para.
pub fn lembrar(app: &AppHandle, x: i32, y: i32) {
    let Some(caminho) = arquivo(app) else {
        return;
    };
    if let Some(gravador) = GRAVADOR.get_or_init(iniciar_gravador) {
        let _ = gravador.send((caminho, x, y));
    }
}

fn iniciar_gravador() -> Option<Sender<Lugar>> {
    let (envia, recebe) = mpsc::channel();
    let criada = std::thread::Builder::new()
        .name("lugar".into())
        .spawn(move || gravar_ao_parar(&recebe));
    match criada {
        Ok(_) => Some(envia),
        Err(erro) => {
            crate::registro::erro(format!("não foi possível gravar a posição: {erro}"));
            None
        }
    }
}

/// Fica bloqueada com a raposa parada; durante o arrasto guarda só o último lugar.
fn gravar_ao_parar(recebe: &Receiver<Lugar>) {
    while let Ok(mut ultimo) = recebe.recv() {
        loop {
            match recebe.recv_timeout(ESPERA) {
                Ok(novo) => ultimo = novo,
                Err(RecvTimeoutError::Timeout) => break,
                Err(RecvTimeoutError::Disconnected) => return,
            }
        }
        let (caminho, x, y) = ultimo;
        let resultado = caminho
            .parent()
            .map_or(Ok(()), fs::create_dir_all)
            .and_then(|()| fs::write(&caminho, format!("{x},{y}")));
        if let Err(erro) = resultado {
            crate::registro::erro(format!("não foi possível gravar a posição: {erro}"));
        }
    }
}

/// Lê o último lugar. Precisa ser chamado antes de redimensionar, que move a janela.
pub fn carregar(app: &AppHandle) -> Option<(i32, i32)> {
    interpretar(&fs::read_to_string(arquivo(app)?).ok()?)
}

/// Devolve a raposa ao lugar salvo. Falso se ele não existe mais em nenhum monitor.
pub fn restaurar(app: &AppHandle, salvo: (i32, i32)) -> tauri::Result<bool> {
    let Some(janela) = app.get_webview_window(crate::JANELA) else {
        return Ok(false);
    };
    let tamanho = janela.outer_size()?;
    // O centro da raposa decide em qual monitor ela estava.
    let centro = (
        salvo.0 + tamanho.width as i32 / 2,
        salvo.1 + tamanho.height as i32 / 2,
    );
    for monitor in janela.available_monitors()? {
        let area = monitor.work_area();
        let (origem, medida) = (area.position, area.size);
        let dentro_x = (origem.x..origem.x + medida.width as i32).contains(&centro.0);
        let dentro_y = (origem.y..origem.y + medida.height as i32).contains(&centro.1);
        if dentro_x && dentro_y {
            let (x, y) = crate::posicao::dentro(
                salvo,
                (tamanho.width, tamanho.height),
                (origem.x, origem.y),
                (medida.width, medida.height),
            );
            janela.set_position(PhysicalPosition::new(x, y))?;
            janela.show()?;
            return Ok(true);
        }
    }
    Ok(false)
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn le_posicao_gravada_e_ignora_lixo() {
        assert_eq!(interpretar("-2560,40\n"), Some((-2560, 40)));
        assert_eq!(interpretar("abc"), None);
        assert_eq!(interpretar("1,"), None);
    }

    #[test]
    fn grava_so_o_ultimo_lugar_do_arrasto() {
        let pasta = std::env::temp_dir().join(format!("eazyp-lugar-{}", std::process::id()));
        let caminho = pasta.join("posicao.txt");
        let (envia, recebe) = mpsc::channel();
        let gravador = std::thread::spawn(move || gravar_ao_parar(&recebe));
        for passo in 1..=3 {
            envia.send((caminho.clone(), passo, passo)).unwrap();
        }
        std::thread::sleep(ESPERA * 3);
        assert_eq!(fs::read_to_string(&caminho).unwrap(), "3,3");
        drop(envia);
        gravador.join().unwrap();
        fs::remove_dir_all(pasta).unwrap();
    }
}
