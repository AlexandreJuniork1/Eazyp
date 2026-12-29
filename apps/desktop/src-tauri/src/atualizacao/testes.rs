//! Testes com um servidor local falso: nada é baixado da internet nem instalado.

use std::io::{Read, Write};
use std::net::TcpListener;
use std::sync::mpsc;

use super::*;

const SHA_DE_ABC: &str = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
const TEMPO: Duration = Duration::from_secs(5);

/// Devolve sempre a mesma resposta e conta o que foi recebido.
fn servidor(resposta: String) -> (String, mpsc::Receiver<String>) {
    let ouvinte = TcpListener::bind("127.0.0.1:0").unwrap();
    let url = format!("http://{}", ouvinte.local_addr().unwrap());
    let (envia, recebe) = mpsc::channel();
    std::thread::spawn(move || {
        for conexao in ouvinte.incoming() {
            let mut conexao = conexao.unwrap();
            let mut recebido = Vec::new();
            let mut parte = [0u8; 4096];
            while !recebido.ends_with(b"\r\n\r\n") {
                match conexao.read(&mut parte) {
                    Ok(lidos) if lidos > 0 => recebido.extend_from_slice(&parte[..lidos]),
                    _ => break,
                }
            }
            let _ = envia.send(String::from_utf8_lossy(&recebido).to_lowercase());
            let _ = conexao.write_all(resposta.as_bytes());
        }
    });
    (url, recebe)
}

/// Sem anunciar o tamanho: o fim é o fechamento da conexão.
fn corpo(status: u16, texto: &str) -> String {
    format!("HTTP/1.1 {status} X\r\nconnection: close\r\n\r\n{texto}")
}

fn lancamento(tag: &str) -> Lancamento {
    Lancamento {
        tag_name: tag.into(),
        assets: vec![Arquivo {
            name: INSTALADOR.into(),
            browser_download_url: format!("{DOWNLOADS}{tag}/{INSTALADOR}"),
            digest: Some(format!("sha256:{SHA_DE_ABC}")),
        }],
    }
}

#[test]
fn so_aceita_versao_maior_e_final() {
    let nova = |tag: &str, atual: &str| {
        lancamento(tag)
            .versao_nova(&Version::parse(atual).unwrap())
            .map(|versao| versao.to_string())
    };
    assert_eq!(nova("v0.10.0", "0.9.0").as_deref(), Some("0.10.0"));
    assert_eq!(nova("v1.0.0", "0.99.99").as_deref(), Some("1.0.0"));
    for tag in [
        "v0.9.0",
        "v0.8.9",
        "v0.0.1",
        "0.10.0",
        "v0.10",
        "v0.10.0-beta",
        "v0.9.0+1",
        "v0.10.0/../v0.1.0",
        "",
    ] {
        assert_eq!(nova(tag, "0.9.0"), None, "{tag}");
    }
}

#[test]
fn so_aceita_o_instalador_do_projeto_com_sha256() {
    let bom = lancamento("v0.5.0");
    let (url, sha256) = bom.instalador().unwrap();
    assert_eq!(
        url,
        "https://github.com/AlexandreJuniork1/Eazyp/releases/download/v0.5.0/Eazyp-Instalador.exe"
    );
    assert_eq!(sha256, SHA_DE_ABC);

    let recusa = |mudar: fn(&mut Arquivo)| {
        let mut ruim = lancamento("v0.5.0");
        mudar(&mut ruim.assets[0]);
        assert!(ruim.instalador().is_err());
    };
    recusa(|a| a.name = "eazyp-instalador.exe".into());
    recusa(|a| a.digest = None);
    recusa(|a| a.digest = Some(format!("md5:{SHA_DE_ABC}")));
    recusa(|a| a.browser_download_url = format!("https://exemplo.com/{INSTALADOR}"));
    recusa(|a| a.browser_download_url = format!("{DOWNLOADS}../../../outro/{INSTALADOR}"));
    // Instalador de outra versão, que poderia ser antiga.
    recusa(|a| a.browser_download_url = format!("{DOWNLOADS}v0.1.0/{INSTALADOR}"));
}

#[test]
fn so_segue_desvio_seguro_para_o_github() {
    let pode = |url: &str| destino_permitido(&reqwest::Url::parse(url).unwrap());
    assert!(pode("https://github.com/x"));
    assert!(pode("https://release-assets.githubusercontent.com/x?sig=1"));
    for url in [
        "http://github.com/x",
        "https://github.com.exemplo.com/x",
        "https://githubusercontent.com.exemplo.com/x",
        "https://falsogithubusercontent.com/x",
        "https://github.com@exemplo.com/x",
    ] {
        assert!(!pode(url), "{url}");
    }
}

#[tokio::test]
async fn consulta_se_apresenta_so_como_eazyp() {
    let json = format!(
        r#"{{"tag_name":"v0.5.0","extra":1,"assets":[{{"name":"{INSTALADOR}",
        "browser_download_url":"x","digest":null}}]}}"#
    );
    let (url, recebido) = servidor(corpo(200, &json));
    let achado = consultar(&url).await.unwrap();
    assert_eq!(achado.tag_name, "v0.5.0");
    assert!(recebido.recv().unwrap().contains("user-agent: eazyp\r\n"));
}

#[tokio::test]
async fn resposta_ruim_vira_aviso() {
    let (url, _recebido) = servidor(corpo(403, "limite"));
    assert_eq!(consultar(&url).await.err().as_deref(), Some(SEM_REDE));
    let (url, _recebido) = servidor(corpo(200, "<html>"));
    assert!(consultar(&url).await.is_err());
}

#[tokio::test]
async fn download_para_no_limite_mesmo_sem_tamanho_anunciado() {
    let (url, _recebido) = servidor(corpo(200, "abcd"));
    assert_eq!(buscar(&url, TEMPO, 4).await.unwrap(), b"abcd");
    let erro = buscar(&url, TEMPO, 3).await.unwrap_err();
    assert!(erro.contains("grande demais"));
}

#[tokio::test]
async fn nao_segue_desvio_para_fora_do_github() {
    let (destino, visitas) = servidor(corpo(200, "abc"));
    let (url, _recebido) = servidor(format!(
        "HTTP/1.1 302 X\r\nlocation: {destino}\r\ncontent-length: 0\r\nconnection: close\r\n\r\n"
    ));
    assert!(buscar(&url, TEMPO, 10).await.is_err());
    assert!(visitas.try_recv().is_err());
}

#[test]
fn conteudo_diferente_e_recusado() {
    assert_eq!(
        guardar(b"abd", SHA_DE_ABC).err().as_deref(),
        Some(SEM_CONFIANCA)
    );
    assert!(guardar(b"abc", "").is_err());
}

#[test]
fn a_pasta_some_quando_nao_instala() {
    let (pasta, caminho, arquivo) = guardar(b"abc", SHA_DE_ABC).unwrap();
    let onde = pasta.path().to_path_buf();
    assert!(caminho.starts_with(&onde));
    // A mesma ordem de `instalar`: o arquivo fecha antes de a pasta ser apagada.
    drop(arquivo);
    drop(pasta);
    assert!(!onde.exists());
}

#[test]
fn conferido_nao_pode_ser_trocado_mas_pode_ser_executado() {
    let sistema = PathBuf::from(std::env::var_os("SystemRoot").unwrap());
    let programa = fs::read(sistema.join(r"System32\whoami.exe")).unwrap();
    let sha256: String = Sha256::digest(&programa)
        .iter()
        .map(|b| format!("{b:02X}"))
        .collect();
    let (pasta, caminho, _arquivo) = guardar(&programa, &sha256).unwrap();
    assert!(fs::write(&caminho, b"outro").is_err());
    assert!(fs::remove_file(&caminho).is_err());
    assert!(fs::rename(&caminho, pasta.path().join("outro.exe")).is_err());
    assert!(fs::rename(pasta.path(), pasta.path().with_extension("x")).is_err());
    assert!(Command::new(&caminho).output().unwrap().status.success());
}

#[test]
fn nao_instala_durante_um_prompt() {
    assert!(sem_geracao(true).is_err());
    assert!(sem_geracao(false).is_ok());
}

#[test]
fn limpa_so_as_pastas_de_atualizacao_e_nunca_durante_uma() {
    let temporarios = tempfile::tempdir().unwrap();
    let antiga = temporarios.path().join(format!("{PREFIXO_DA_PASTA}abc"));
    let alheia = temporarios.path().join("outra");
    fs::create_dir(&antiga).unwrap();
    fs::write(antiga.join(INSTALADOR), b"abc").unwrap();
    fs::create_dir(&alheia).unwrap();
    let vez = Vez::pegar().unwrap();
    assert!(Vez::pegar().is_none());
    limpar_antigas(temporarios.path());
    assert!(antiga.exists());
    drop(vez);
    limpar_antigas(temporarios.path());
    assert!(!antiga.exists());
    assert!(alheia.exists());
}
