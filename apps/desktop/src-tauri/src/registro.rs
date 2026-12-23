//! Registro de erros em arquivo: no app instalado não há console para mostrá-los.
//! Nunca recebe chave, texto do usuário nem corpo devolvido pelo provedor.

use std::fmt::Display;
use std::fs::{self, OpenOptions};
use std::io::{self, Write};
use std::path::{Path, PathBuf};
use std::sync::OnceLock;

use tauri::{AppHandle, Manager};

/// Acima disto o arquivo recomeça do zero.
const LIMITE: u64 = 64 * 1024;
static ARQUIVO: OnceLock<PathBuf> = OnceLock::new();

/// Escolhe o arquivo, na pasta de registros do app. Antes disto, nada é gravado.
pub fn definir(app: &AppHandle) {
    if let Ok(pasta) = app.path().app_log_dir() {
        let _ = ARQUIVO.set(pasta.join("erros.log"));
    }
}

/// Acrescenta uma linha ao registro. Falhar aqui não tem onde ser avisado.
pub fn erro(mensagem: impl Display) {
    if let Some(caminho) = ARQUIVO.get() {
        let _ = acrescentar(caminho, &mensagem.to_string());
    }
}

fn acrescentar(caminho: &Path, mensagem: &str) -> io::Result<()> {
    if let Some(pasta) = caminho.parent() {
        fs::create_dir_all(pasta)?;
    }
    let cheio = fs::metadata(caminho).is_ok_and(|dados| dados.len() > LIMITE);
    let mut arquivo = OpenOptions::new()
        .create(true)
        .write(true)
        .append(!cheio)
        .truncate(cheio)
        .open(caminho)?;
    writeln!(arquivo, "{mensagem}")
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn acrescenta_linhas_e_recomeca_quando_passa_do_limite() {
        let pasta = std::env::temp_dir().join(format!("eazyp-registro-{}", std::process::id()));
        let caminho = pasta.join("erros.log");
        acrescentar(&caminho, "um").unwrap();
        acrescentar(&caminho, "dois").unwrap();
        assert_eq!(fs::read_to_string(&caminho).unwrap(), "um\ndois\n");
        fs::write(&caminho, "x".repeat(LIMITE as usize + 1)).unwrap();
        acrescentar(&caminho, "três").unwrap();
        assert_eq!(fs::read_to_string(&caminho).unwrap(), "três\n");
        fs::remove_dir_all(pasta).unwrap();
    }
}
