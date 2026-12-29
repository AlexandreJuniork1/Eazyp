//! Atualização automática: procura a versão nova no GitHub, baixa o instalador, confere e executa.
//! A interface só pede: endereço e versão saem daqui.

use std::fs::{self, File, OpenOptions};
use std::io::{self, Read};
use std::os::windows::fs::OpenOptionsExt;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, PoisonError};
use std::time::Duration;

use reqwest::redirect::Policy;
use semver::Version;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tauri::{AppHandle, Emitter};
use tempfile::TempDir;
use windows_sys::Win32::Storage::FileSystem::FILE_SHARE_READ;

const CONSULTA: &str = "https://api.github.com/repos/AlexandreJuniork1/Eazyp/releases/latest";
const DOWNLOADS: &str = "https://github.com/AlexandreJuniork1/Eazyp/releases/download/";
const INSTALADOR: &str = "Eazyp-Instalador.exe";
/// Do instalador NSIS do Tauri: sem perguntas, em modo de atualização e reabrindo o app no fim.
const ARGUMENTOS: [&str; 3] = ["/P", "/UPDATE", "/R"];
const PREFIXO_DA_PASTA: &str = "eazyp-atualizacao-";

const LIMITE_DA_CONSULTA: usize = 1024 * 1024;
const LIMITE_DO_INSTALADOR: usize = 100 * 1024 * 1024;
const TEMPO_DA_CONSULTA: Duration = Duration::from_secs(20);
const TEMPO_DO_DOWNLOAD: Duration = Duration::from_secs(10 * 60);
/// Deixa o app abrir em paz antes da primeira consulta.
const ESPERA_INICIAL: Duration = Duration::from_secs(10);
const INTERVALO: Duration = Duration::from_secs(24 * 60 * 60);

const EM_DIA: &str = "Você já está na versão mais nova.";
const SEM_REDE: &str = "Não consegui falar com o GitHub. Confira a internet.";
const SEM_CONFIANCA: &str =
    "Não deu para confirmar que o instalador é o original. Nada foi instalado.";
const SEM_ARQUIVO: &str = "Não consegui preparar o instalador. Tente de novo.";

/// Versão nova já encontrada, para o painel que abrir depois do aviso.
static NOVA: Mutex<Option<String>> = Mutex::new(None);
static INSTALANDO: AtomicBool = AtomicBool::new(false);

/// Uma instalação por vez; libera em qualquer saída.
struct Vez;

impl Vez {
    fn pegar() -> Option<Self> {
        // `then_some` criaria e descartaria um `Vez` na recusa, soltando a trava de quem a tem.
        (!INSTALANDO.swap(true, Ordering::SeqCst)).then(|| Self)
    }
}

impl Drop for Vez {
    fn drop(&mut self) {
        INSTALANDO.store(false, Ordering::SeqCst);
    }
}

/// O que o painel mostra.
#[derive(Clone, Serialize)]
pub struct Estado {
    versao: Option<String>,
    aviso: Option<String>,
}

#[derive(Deserialize)]
struct Lancamento {
    tag_name: String,
    assets: Vec<Arquivo>,
}

#[derive(Deserialize)]
struct Arquivo {
    name: String,
    browser_download_url: String,
    digest: Option<String>,
}

impl Lancamento {
    /// A versão publicada, só se for maior que a atual e final (vX.Y.Z).
    fn versao_nova(&self, atual: &Version) -> Option<Version> {
        let versao = Version::parse(self.tag_name.strip_prefix('v')?).ok()?;
        (versao.pre.is_empty() && versao.build.is_empty() && versao > *atual).then_some(versao)
    }

    /// Endereço e SHA-256 do instalador.
    // shortcut: a integridade depende da conta do GitHub, de onde vêm o arquivo e o SHA-256;
    // assinar o instalador com chave própria quando o dono do projeto criar uma.
    fn instalador(&self) -> Result<(&str, &str), String> {
        let arquivo = self
            .assets
            .iter()
            .find(|arquivo| arquivo.name == INSTALADOR)
            .ok_or("A versão nova ainda não tem instalador. Tente mais tarde.")?;
        // Endereço inteiro, e não só o começo: um "../" no meio levaria a outro lugar.
        if arquivo.browser_download_url != format!("{DOWNLOADS}{}/{INSTALADOR}", self.tag_name) {
            return Err(SEM_CONFIANCA.into());
        }
        let sha256 = arquivo
            .digest
            .as_deref()
            .and_then(|digest| digest.strip_prefix("sha256:"))
            .ok_or(SEM_CONFIANCA)?;
        Ok((&arquivo.browser_download_url, sha256))
    }
}

/// O GitHub entrega o arquivo por outro endereço dele; qualquer outro destino é recusado.
fn destino_permitido(url: &reqwest::Url) -> bool {
    url.scheme() == "https"
        && url.host_str().is_some_and(|servidor| {
            servidor == "github.com" || servidor.ends_with(".githubusercontent.com")
        })
}

async fn buscar(url: &str, tempo: Duration, limite: usize) -> Result<Vec<u8>, String> {
    let sem_rede = |_: reqwest::Error| SEM_REDE.to_string();
    let desvios = Policy::custom(|desvio| {
        if desvio.previous().len() <= 5 && destino_permitido(desvio.url()) {
            desvio.follow()
        } else {
            desvio.error("desvio recusado")
        }
    });
    let mut resposta = reqwest::Client::builder()
        // A API do GitHub exige um nome; este não diz nada sobre a pessoa.
        .user_agent("Eazyp")
        .timeout(tempo)
        .redirect(desvios)
        .build()
        .map_err(sem_rede)?
        .get(url)
        .send()
        .await
        .and_then(reqwest::Response::error_for_status)
        .map_err(sem_rede)?;
    let mut corpo = Vec::new();
    // Conta o que chega de fato: o tamanho anunciado pode faltar ou mentir.
    while let Some(parte) = resposta.chunk().await.map_err(sem_rede)? {
        if corpo.len() + parte.len() > limite {
            return Err("O arquivo da atualização é grande demais. Nada foi instalado.".into());
        }
        corpo.extend_from_slice(&parte);
    }
    Ok(corpo)
}

async fn consultar(url: &str) -> Result<Lancamento, String> {
    let corpo = buscar(url, TEMPO_DA_CONSULTA, LIMITE_DA_CONSULTA).await?;
    serde_json::from_slice(&corpo).map_err(|_| "Não entendi a resposta do GitHub.".into())
}

/// Grava o instalador em pasta nova e confere o SHA-256. Se falhar, a pasta é apagada.
/// Enquanto o arquivo devolvido estiver aberto, ninguém troca o que foi conferido.
fn guardar(programa: &[u8], sha256: &str) -> Result<(TempDir, PathBuf, File), String> {
    let falha = |erro: io::Error| {
        crate::registro::erro(format!("não foi possível preparar o instalador: {erro}"));
        SEM_ARQUIVO.to_string()
    };
    let pasta = tempfile::Builder::new()
        .prefix(PREFIXO_DA_PASTA)
        .tempdir()
        .map_err(falha)?;
    let caminho = pasta.path().join(INSTALADOR);
    fs::write(&caminho, programa).map_err(falha)?;
    let (arquivo, resumo) = travar(&caminho).map_err(falha)?;
    if !resumo.eq_ignore_ascii_case(sha256) {
        return Err(SEM_CONFIANCA.into());
    }
    Ok((pasta, caminho, arquivo))
}

/// Abre só para leitura, impede escrita e troca, e calcula o SHA-256 do que está no disco.
/// Aberto também para escrita, o Windows não deixaria executá-lo.
fn travar(caminho: &Path) -> io::Result<(File, String)> {
    let mut arquivo = OpenOptions::new()
        .read(true)
        .share_mode(FILE_SHARE_READ)
        .open(caminho)?;
    let mut conteudo = Vec::new();
    arquivo.read_to_end(&mut conteudo)?;
    let resumo = Sha256::digest(&conteudo)
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect();
    Ok((arquivo, resumo))
}

/// Fechar o app agora perderia uma chamada já paga ou a cópia que a Flechada guardou.
fn ocupado() -> bool {
    crate::ia::em_andamento() || crate::flechada::em_uso() || crate::recorte::em_andamento()
}

fn sem_geracao(gerando: bool) -> Result<(), String> {
    if gerando {
        return Err("Espere a raposa terminar e tente de novo.".into());
    }
    Ok(())
}

async fn instalar(app: &AppHandle) -> Result<(), String> {
    let _vez = Vez::pegar().ok_or("A atualização já está em andamento.")?;
    sem_geracao(ocupado())?;
    // Consulta de novo: o aviso pode ter ficado horas na tela.
    let lancamento = consultar(CONSULTA).await?;
    lancamento
        .versao_nova(&app.package_info().version)
        .ok_or(EM_DIA)?;
    let (url, sha256) = lancamento.instalador()?;
    let programa = buscar(url, TEMPO_DO_DOWNLOAD, LIMITE_DO_INSTALADOR).await?;
    let (pasta, caminho, _arquivo) = guardar(&programa, sha256)?;
    // Um prompt pode ter começado durante o download.
    sem_geracao(ocupado())?;
    Command::new(&caminho)
        .args(ARGUMENTOS)
        .spawn()
        .map_err(|erro| {
            crate::registro::erro(format!("não foi possível abrir o instalador: {erro}"));
            "Não consegui abrir o instalador. Tente de novo.".to_string()
        })?;
    // O instalador ainda precisa dela; `limpar_antigas` a apaga em outra abertura.
    let _ = pasta.keep();
    app.exit(0);
    Ok(())
}

/// Baixa, confere e instala a versão nova. O app fecha, e o instalador o abre de novo.
#[tauri::command]
pub async fn atualizar_agora(app: AppHandle) -> Result<(), String> {
    let resultado = instalar(&app).await;
    if let Err(motivo) = &resultado {
        crate::registro::erro(format!("a atualização falhou: {motivo}"));
        // Com o painel aberto o balão se cala, e o cartão mostra o motivo.
        let _ = crate::balao::falar(app, motivo.clone());
    }
    resultado
}

/// Para o painel que abriu depois do aviso.
#[tauri::command]
pub fn estado_da_atualizacao() -> Estado {
    Estado {
        versao: NOVA.lock().unwrap_or_else(PoisonError::into_inner).clone(),
        aviso: None,
    }
}

/// Procura uma versão nova. Só a busca pedida pela pessoa responde quando não há novidade.
async fn procurar(app: &AppHandle, pedida: bool) {
    let achado = consultar(CONSULTA)
        .await
        .map(|lancamento| lancamento.versao_nova(&app.package_info().version));
    let (nova, texto) = match achado {
        Ok(Some(versao)) => (
            Some(versao.to_string()),
            format!("Saiu a versão {versao}! Clique em mim para atualizar."),
        ),
        Ok(None) => (None, EM_DIA.into()),
        Err(motivo) => (None, motivo),
    };
    if nova.is_none() && !pedida {
        return;
    }
    let falou = crate::balao::falar(app.clone(), texto.clone()).unwrap_or(false);
    let aviso = (nova.is_none() && !falou).then_some(texto);
    if nova.is_some() {
        *NOVA.lock().unwrap_or_else(PoisonError::into_inner) = nova;
    }
    let estado = Estado {
        aviso,
        ..estado_da_atualizacao()
    };
    let _ = app.emit_to(crate::painel::JANELA_PAINEL, "atualizacao:estado", estado);
    // Falas desligadas ou raposa escondida: sem isto, o clique no menu pareceria não funcionar.
    if pedida
        && !falou
        && let Err(erro) = crate::painel::abrir(app)
    {
        crate::registro::erro(format!("não foi possível abrir o painel: {erro}"));
    }
}

/// Chamado pelo menu da bandeja.
pub fn procurar_agora(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move { procurar(&app, true).await });
}

/// Procura logo depois de abrir e uma vez por dia, em segundo plano.
pub fn iniciar(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(ESPERA_INICIAL).await;
        limpar_antigas(&std::env::temp_dir());
        loop {
            procurar(&app, false).await;
            tokio::time::sleep(INTERVALO).await;
        }
    });
}

/// Apaga instaladores de atualizações passadas. Um ainda em uso fica para a próxima abertura.
fn limpar_antigas(temporarios: &Path) {
    // Uma instalação já pedida está usando a pasta dela.
    let Some(_vez) = Vez::pegar() else {
        return;
    };
    for pasta in fs::read_dir(temporarios).into_iter().flatten().flatten() {
        if pasta
            .file_name()
            .to_string_lossy()
            .starts_with(PREFIXO_DA_PASTA)
        {
            let _ = fs::remove_dir_all(pasta.path());
        }
    }
}

#[cfg(test)]
mod testes;
