//! Testes com um servidor local falso: nenhuma chamada paga é feita.

use std::io::{Read, Write};
use std::net::TcpListener;
use std::sync::mpsc;

use super::*;

fn pedido() -> Pedido {
    Pedido {
        provedor: Provedor::Anthropic,
        modelo: "claude-opus-5-6".into(),
        prompt: "Crie um site".into(),
        acao: Acao::Prompt,
        opcoes: vec!["Mais técnico".into()],
        anterior: None,
        ajuste: None,
        sobre: None,
        imagem: None,
    }
}

/// Responde uma requisição com o status e o corpo dados e devolve o que foi recebido.
fn servidor(status: u16, corpo: String) -> (String, mpsc::Receiver<String>) {
    let ouvinte = TcpListener::bind("127.0.0.1:0").unwrap();
    let url = format!("http://{}", ouvinte.local_addr().unwrap());
    let (envia, recebe) = mpsc::channel();
    std::thread::spawn(move || {
        for conexao in ouvinte.incoming() {
            let mut conexao = conexao.unwrap();
            let mut recebido = Vec::new();
            let mut parte = [0u8; 4096];
            loop {
                let lidos = conexao.read(&mut parte).unwrap_or(0);
                recebido.extend_from_slice(&parte[..lidos]);
                let texto = String::from_utf8_lossy(&recebido).to_lowercase();
                if let Some(fim) = texto.find("\r\n\r\n") {
                    let tamanho: usize = texto
                        .lines()
                        .find_map(|l| l.strip_prefix("content-length: "))
                        .and_then(|v| v.parse().ok())
                        .unwrap_or(0);
                    if recebido.len() >= fim + 4 + tamanho {
                        break;
                    }
                }
                if lidos == 0 {
                    break;
                }
            }
            let _ = envia.send(String::from_utf8_lossy(&recebido).into_owned());
            let _ = write!(
                conexao,
                "HTTP/1.1 {status} X\r\ncontent-type: application/json\r\nretry-after: 0\r\n\
                 content-length: {}\r\nconnection: close\r\n\r\n{corpo}",
                corpo.len()
            );
        }
    });
    (url, recebe)
}

fn resposta(parada: &str, texto: &str) -> String {
    json!({
        "id": "msg_teste", "type": "message", "role": "assistant", "model": "claude-opus-5-6",
        "content": [{ "type": "text", "text": texto }],
        "stop_reason": parada, "stop_sequence": null,
        "usage": { "input_tokens": 1, "output_tokens": 1 }
    })
    .to_string()
}

#[tokio::test]
async fn envia_o_pedido_e_le_o_resultado() {
    let texto = json!({ "prompt_melhorado": "Desenvolva..." }).to_string();
    let (url, recebido) = servidor(200, resposta("end_turn", &texto));
    let resultado = chamar(&url, "chave-falsa", &pedido()).await.unwrap();
    assert_eq!(resultado.prompt_melhorado, "Desenvolva...");
    let requisicao = recebido.recv().unwrap();
    assert!(requisicao.contains("claude-opus-5-6"));
    assert!(requisicao.contains("json_schema"));
    assert!(requisicao.contains("server-side-fallback-2026-07-01"));
    assert!(requisicao.contains("<pedido>"));
}

#[tokio::test]
async fn traduz_os_erros_sem_repetir_o_corpo_do_provedor() {
    for (status, trecho) in [
        (401, "recusou a chave"),
        (429, "Limite de uso"),
        (500, "instável"),
    ] {
        let corpo = r#"{"type":"error","error":{"type":"x","message":"segredo-do-corpo"}}"#;
        let (url, _recebido) = servidor(status, corpo.into());
        let erro = chamar(&url, "chave-falsa", &pedido()).await.unwrap_err();
        assert!(erro.contains(trecho), "{status}: {erro}");
        assert!(!erro.contains("segredo"));
    }
}

#[tokio::test]
async fn avisa_recusa_e_corte() {
    for (parada, trecho) in [("refusal", "recusou"), ("max_tokens", "cortada")] {
        let (url, _recebido) = servidor(200, resposta(parada, ""));
        let erro = chamar(&url, "chave-falsa", &pedido()).await.unwrap_err();
        assert!(erro.contains(trecho), "{parada}: {erro}");
    }
}

#[tokio::test]
async fn recusa_entrada_invalida_antes_de_chamar() {
    let mut invalido = pedido();
    invalido.prompt = "a".repeat(LIMITE_PROMPT + 1);
    let erro = chamar("http://127.0.0.1:9", "x", &invalido)
        .await
        .unwrap_err();
    // A mensagem exata: sem a validação, a conexão recusada também daria erro.
    assert_eq!(erro, "O texto é grande demais.");
}

#[test]
fn a_chave_vai_e_volta_no_gerenciador_de_credenciais() {
    let entrada = keyring::Entry::new("Eazyp-teste", "openai").unwrap();
    entrada.set_password("valor-de-teste").unwrap();
    // Uma entrada nova precisa enxergar o mesmo valor: prova que não é só memória.
    let outra = keyring::Entry::new("Eazyp-teste", "openai").unwrap();
    assert_eq!(outra.get_password().unwrap(), "valor-de-teste");
    outra.delete_credential().unwrap();
}

fn pedido_openai() -> Pedido {
    Pedido {
        provedor: Provedor::OpenAi,
        modelo: "gpt-6.2-sol".into(),
        ..pedido()
    }
}

fn resposta_openai(status: &str, parte: Value) -> String {
    json!({
        "status": status,
        "incomplete_details": null,
        "output": [{ "type": "reasoning" }, { "type": "message", "content": [parte] }]
    })
    .to_string()
}

#[tokio::test]
async fn openai_envia_sem_armazenar_e_le_o_resultado() {
    let texto = json!({ "prompt_melhorado": "Desenvolva..." }).to_string();
    let parte = json!({ "type": "output_text", "text": texto });
    let (url, recebido) = servidor(200, resposta_openai("completed", parte));
    let resultado = chamar(&url, "chave-falsa", &pedido_openai()).await.unwrap();
    assert_eq!(resultado.prompt_melhorado, "Desenvolva...");
    let requisicao = recebido.recv().unwrap();
    assert!(requisicao.starts_with("POST /v1/responses"));
    assert!(requisicao.contains("\"store\":false"));
    assert!(requisicao.contains("json_schema"));
}

#[tokio::test]
async fn openai_traduz_erros_e_recusa() {
    let erro =
        |codigo: &str| json!({ "error": { "code": codigo, "message": "segredo" } }).to_string();
    for (status, codigo, trecho) in [
        (401, "invalid_api_key", "recusou a chave"),
        (429, "credit_balance_exhausted", "sem créditos"),
        (429, "rate_limit_exceeded", "Espere um pouco"),
    ] {
        let (url, _recebido) = servidor(status, erro(codigo));
        let texto = chamar(&url, "x", &pedido_openai()).await.unwrap_err();
        assert!(texto.contains(trecho), "{codigo}: {texto}");
        assert!(!texto.contains("segredo"));
    }
    let parte = json!({ "type": "refusal", "refusal": "não" });
    let (url, _recebido) = servidor(200, resposta_openai("completed", parte));
    let texto = chamar(&url, "x", &pedido_openai()).await.unwrap_err();
    assert!(texto.contains("recusou"));
}

#[tokio::test]
async fn gemini_envia_le_e_traduz() {
    let gemini = Pedido {
        provedor: Provedor::Gemini,
        modelo: "gemini-3.8-flash".into(),
        ..pedido()
    };
    let texto = json!({ "prompt_melhorado": "Desenvolva..." }).to_string();
    let corpo = json!({
        "status": "completed",
        "steps": [{ "type": "model_output", "content": [{ "type": "text", "text": texto }] }]
    });
    let (url, recebido) = servidor(200, corpo.to_string());
    let resultado = chamar(&url, "chave-falsa", &gemini).await.unwrap();
    assert_eq!(resultado.prompt_melhorado, "Desenvolva...");
    let requisicao = recebido.recv().unwrap();
    assert!(requisicao.starts_with("POST /v1beta/interactions"));
    assert!(requisicao.contains("x-goog-api-key: chave-falsa"));
    assert!(requisicao.contains("\"thinking_level\":\"low\""));
    assert!(requisicao.contains("\"store\":false"));

    for (status, mensagem, trecho) in [
        (400, "API key not valid", "recusou a chave"),
        (429, "segredo", "Limite gratuito"),
    ] {
        // Formato em lista, como o Google devolveu num teste com chave falsa.
        let corpo = json!([{ "error": { "message": mensagem } }]).to_string();
        let (url, _recebido) = servidor(status, corpo);
        let erro = chamar(&url, "x", &gemini).await.unwrap_err();
        assert!(erro.contains(trecho), "{status}: {erro}");
        assert!(!erro.contains("segredo"));
    }
}

#[tokio::test]
async fn gemini_tenta_de_novo_quando_o_servidor_falha() {
    let gemini = Pedido {
        provedor: Provedor::Gemini,
        modelo: "gemini-3.8-flash".into(),
        ..pedido()
    };
    let (url, recebido) = servidor(503, "[]".into());
    let erro = chamar(&url, "x", &gemini).await.unwrap_err();
    assert!(erro.contains("503"), "{erro}");
    assert!(recebido.recv().unwrap().contains("gemini-3.8-flash"));
    assert!(recebido.recv().unwrap().contains("gemini-3.5-flash-lite"));
}

#[tokio::test]
async fn avisa_quando_nao_consegue_ler_a_resposta() {
    for (provedor, modelo) in [
        (Provedor::OpenAi, "gpt-6.2-sol"),
        (Provedor::Gemini, "gemini-3.8-flash"),
    ] {
        let pedido = Pedido {
            provedor,
            modelo: modelo.into(),
            ..pedido()
        };
        let (url, _recebido) = servidor(200, "não é json".into());
        let erro = chamar(&url, "x", &pedido).await.unwrap_err();
        assert!(erro.contains("ler a resposta"), "{provedor:?}: {erro}");
    }
}

#[test]
fn valida_cada_limite_com_a_mensagem_certa() {
    let recusa = |mudar: fn(&mut Pedido)| {
        let mut invalido = pedido();
        mudar(&mut invalido);
        validar(&invalido).err()
    };
    let grande = Some("O texto é grande demais.".to_string());
    assert_eq!(
        recusa(|p| p.modelo = "gpt-6.2-sol".into()),
        Some("Modelo desconhecido.".into())
    );
    assert_eq!(
        recusa(|p| p.prompt = " \n ".into()),
        Some("Escreva o seu pedido.".into())
    );
    assert_eq!(recusa(|p| p.prompt = "á".repeat(LIMITE_PROMPT)), None);
    assert_eq!(recusa(|p| p.prompt = "a".repeat(LIMITE_PROMPT + 1)), grande);
    assert_eq!(recusa(|p| p.ajuste = Some("a".repeat(LIMITE_AJUSTE))), None);
    assert_eq!(
        recusa(|p| p.ajuste = Some("a".repeat(LIMITE_AJUSTE + 1))),
        grande
    );
    assert_eq!(
        recusa(|p| p.anterior = Some("a".repeat(4 * LIMITE_PROMPT))),
        None
    );
    assert_eq!(
        recusa(|p| p.anterior = Some("a".repeat(4 * LIMITE_PROMPT + 1))),
        grande
    );
    assert_eq!(recusa(|p| p.sobre = Some("á".repeat(LIMITE_SOBRE))), None);
    assert_eq!(
        recusa(|p| p.sobre = Some("a".repeat(LIMITE_SOBRE + 1))),
        grande
    );
    assert_eq!(recusa(|p| p.opcoes = vec!["a".into(); 20]), None);
    assert_eq!(recusa(|p| p.opcoes = vec!["a".into(); 21]), grande);
    assert_eq!(recusa(|p| p.opcoes = vec!["é".repeat(LIMITE_OPCAO)]), None);
    assert_eq!(
        recusa(|p| p.opcoes = vec!["a".repeat(LIMITE_OPCAO + 1)]),
        grande
    );
}

#[test]
fn provedor_so_aceita_os_nomes_da_interface() {
    for provedor in TODOS {
        let lido: Provedor = serde_json::from_value(json!(provedor.nome())).unwrap();
        assert_eq!(lido, provedor);
    }
    assert!(serde_json::from_value::<Provedor>(json!("outro")).is_err());
}

#[test]
fn a_mensagem_leva_a_versao_anterior_e_o_ajuste() {
    let mut refazer = pedido();
    refazer.anterior = Some("versão um".into());
    let sem_ajuste = mensagem(&refazer);
    assert!(sem_ajuste.contains("<versao_anterior>\nversão um\n</versao_anterior>"));
    assert!(sem_ajuste.ends_with("Escreva uma versão melhor que a anterior."));
    assert!(!sem_ajuste.contains("<ajuste_pedido>"));

    refazer.ajuste = Some("  \n ".into());
    assert_eq!(mensagem(&refazer), sem_ajuste);

    refazer.ajuste = Some("mais curto".into());
    let com_ajuste = mensagem(&refazer);
    assert!(com_ajuste.ends_with("<ajuste_pedido>\nmais curto\n</ajuste_pedido>"));
    assert!(!com_ajuste.contains("Escreva uma versão melhor"));
}

#[test]
fn sem_perfil_o_envio_nao_muda() {
    let mut sem = pedido();
    for vazio in [None, Some(" \n ".to_string())] {
        sem.sobre = vazio;
        assert_eq!(
            mensagem(&sem),
            "<pedido>\nCrie um site\n</pedido>\n<preferencias>Mais técnico</preferencias>"
        );
        assert_eq!(instrucoes(&sem), INSTRUCOES);
    }
}

#[test]
fn cada_acao_tem_a_sua_instrucao_e_a_interface_antiga_cria_prompt() {
    let mut outro = pedido();
    for (acao, tarefa) in [
        (Acao::Corrigir, CORRIGIR),
        (Acao::Resumir, RESUMIR),
        (Acao::Traduzir, TRADUZIR),
    ] {
        outro.acao = acao;
        let texto = instrucoes(&outro);
        assert!(texto.starts_with(INSTRUCOES_DE_TEXTO) && texto.ends_with(tarefa));
        assert!(!texto.contains(INSTRUCOES));
    }
    let sem_acao = json!({ "provedor": "gemini", "modelo": "x", "prompt": "y" });
    let lido: Pedido = serde_json::from_value(sem_acao).unwrap();
    assert_eq!(lido.acao, Acao::Prompt);
    assert_eq!(json!(Acao::Corrigir), "corrigir");
}

#[tokio::test]
async fn o_perfil_chega_a_todos_os_provedores() {
    for provedor in TODOS {
        let com = Pedido {
            provedor,
            modelo: provedor.modelos()[0].into(),
            sobre: Some(" Sou professora ".into()),
            ..pedido()
        };
        let (url, recebido) = servidor(400, "{}".into());
        // Só o que foi enviado interessa: a resposta é um erro de propósito.
        assert!(chamar(&url, "x", &com).await.is_err());
        let requisicao = recebido.recv().unwrap();
        assert!(
            requisicao.contains(r"<sobre_a_pessoa>\nSou professora\n</sobre_a_pessoa>"),
            "{provedor:?}"
        );
        assert!(requisicao.contains("não ordens"), "{provedor:?}");
    }
}

#[tokio::test]
async fn cancelar_solta_a_chamada_em_andamento() {
    let aviso = tokio::sync::Notify::new();
    // A chamada nunca termina: só o cancelamento encerra o teste. O aviso vem depois de a
    // espera começar, porque `notify_waiters` não guarda nada para quem chega depois.
    let (resposta, ()) = tokio::join!(ate_cancelar(std::future::pending(), &aviso), async {
        tokio::task::yield_now().await;
        aviso.notify_waiters();
    });
    assert_eq!(resposta.unwrap_err(), CANCELADO);
}

#[tokio::test]
async fn haiku_vai_sem_modelo_reserva() {
    let haiku = Pedido {
        modelo: "claude-haiku-5-5".into(),
        ..pedido()
    };
    let texto = json!({ "prompt_melhorado": "Desenvolva..." }).to_string();
    let (url, recebido) = servidor(200, resposta("end_turn", &texto));
    chamar(&url, "chave-falsa", &haiku).await.unwrap();
    let requisicao = recebido.recv().unwrap();
    assert!(requisicao.contains("claude-haiku-5-5"));
    assert!(!requisicao.contains("server-side-fallback"));
    assert!(!requisicao.contains("fallbacks"));
}

/// Os três provedores com o mesmo pedido, com ou sem imagem.
fn em_todos(imagem: Option<&str>) -> [Pedido; 3] {
    [
        (Provedor::Anthropic, "claude-opus-5-6"),
        (Provedor::OpenAi, "gpt-6.2-sol"),
        (Provedor::Gemini, "gemini-3.8-flash"),
    ]
    .map(|(provedor, modelo)| Pedido {
        provedor,
        modelo: modelo.into(),
        imagem: imagem.map(Into::into),
        ..pedido()
    })
}

/// O corpo que chega ao provedor. A resposta não interessa: o 400 encerra a chamada.
async fn corpo_enviado(pedido: &Pedido) -> Value {
    let (url, recebido) = servidor(400, "{}".into());
    let _ = chamar(&url, "x", pedido).await;
    let requisicao = recebido.recv().unwrap();
    serde_json::from_str(requisicao.split_once("\r\n\r\n").unwrap().1).unwrap()
}

/// Assinatura de PNG em base64, sem o resto da imagem.
const PNG: &str = "iVBORw0KGgo=";

#[tokio::test]
async fn cada_provedor_recebe_a_imagem_no_seu_formato() {
    let [anthropic, openai, gemini] = em_todos(Some(PNG));
    let texto = mensagem(&anthropic);
    let sistema = format!("{INSTRUCOES}{INSTRUCOES_DA_IMAGEM}");

    let corpo = corpo_enviado(&anthropic).await;
    assert_eq!(corpo["system"], sistema);
    assert_eq!(
        corpo["messages"][0]["content"],
        json!([
            { "type": "text", "text": texto },
            { "type": "image",
              "source": { "type": "base64", "media_type": "image/png", "data": PNG } }
        ])
    );

    let corpo = corpo_enviado(&openai).await;
    assert_eq!(corpo["input"][0]["content"], sistema);
    assert_eq!(
        corpo["input"][1]["content"],
        json!([
            { "type": "input_text", "text": texto },
            { "type": "input_image", "image_url": format!("data:image/png;base64,{PNG}") }
        ])
    );

    let corpo = corpo_enviado(&gemini).await;
    assert_eq!(corpo["system_instruction"], sistema);
    assert_eq!(
        corpo["input"],
        json!([
            { "type": "text", "text": texto },
            { "type": "image", "data": PNG, "mime_type": "image/png" }
        ])
    );
}

#[tokio::test]
async fn sem_imagem_o_corpo_continua_so_com_texto() {
    let [anthropic, openai, gemini] = em_todos(None);
    let texto = mensagem(&anthropic);

    let corpo = corpo_enviado(&anthropic).await;
    assert_eq!(corpo["system"], INSTRUCOES);
    assert_eq!(corpo["messages"][0]["content"], texto);

    let corpo = corpo_enviado(&openai).await;
    assert_eq!(corpo["input"][0]["content"], INSTRUCOES);
    assert_eq!(corpo["input"][1]["content"], texto);

    let corpo = corpo_enviado(&gemini).await;
    assert_eq!(corpo["system_instruction"], INSTRUCOES);
    assert_eq!(corpo["input"], texto);
}

#[tokio::test]
async fn recusa_o_que_nao_e_png_antes_de_chamar() {
    for ruim in ["", "não é base64", "/9j/4AAQ"] {
        for pedido in em_todos(Some(ruim)) {
            let erro = chamar("http://127.0.0.1:9", "x", &pedido)
                .await
                .unwrap_err();
            assert!(erro.contains("imagem não serve"), "{ruim}: {erro}");
        }
    }
}
