//! Lugar da raposa: grava em disco para ela reaparecer onde foi deixada.

use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;

use tauri::{AppHandle, Manager, PhysicalPosition};

/// Conta as mudanças de posição: durante o arrasto só a última é gravada.
static VEZ: AtomicU64 = AtomicU64::new(0);
/// Quanto a raposa precisa ficar parada para o lugar ser gravado.
const ESPERA: Duration = Duration::from_millis(500);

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
    let vez = VEZ.fetch_add(1, Ordering::SeqCst) + 1;
    let Some(caminho) = arquivo(app) else {
        return;
    };
    std::thread::spawn(move || {
        std::thread::sleep(ESPERA);
        if VEZ.load(Ordering::SeqCst) != vez {
            return;
        }
        let resultado = caminho
            .parent()
            .map_or(Ok(()), fs::create_dir_all)
            .and_then(|()| fs::write(&caminho, format!("{x},{y}")));
        if let Err(erro) = resultado {
            eprintln!("não foi possível gravar a posição: {erro}");
        }
    });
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
}
