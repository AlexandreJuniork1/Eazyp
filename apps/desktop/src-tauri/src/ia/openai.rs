//! Chamada à OpenAI (Responses API), sem guardar o pedido no servidor deles.

use serde_json::{Value, json};

use super::{
    LIMITE_ESPERA, Pedido, Resposta, falha_de_leitura, instrucoes, ler_resultado, mensagem,
};

pub const URL_DA_API: &str = "https://api.openai.com";

fn corpo(pedido: &Pedido) -> Value {
    let conteudo = match &pedido.imagem {
        Some(imagem) => json!([
            { "type": "input_text", "text": mensagem(pedido) },
            { "type": "input_image", "image_url": format!("data:image/png;base64,{imagem}") }
        ]),
        None => json!(mensagem(pedido)),
    };
    json!({
        "model": pedido.modelo,
        "store": false,
        "max_output_tokens": 16_000,
        "input": [
            { "role": "system", "content": instrucoes(pedido) },
            { "role": "user", "content": conteudo }
        ],
        "text": { "format": {
            "type": "json_schema",
            "name": "prompt_melhorado",
            "strict": true,
            "schema": super::esquema()
        } }
    })
}

pub async fn chamar(url: &str, chave: &str, pedido: &Pedido) -> Result<Resposta, String> {
    let cliente = reqwest::Client::builder()
        .timeout(LIMITE_ESPERA)
        // Sem redirecionamento: a chave nunca segue para outro endereço.
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .map_err(|_| "Não foi possível preparar a conexão.".to_string())?;
    let resposta = cliente
        .post(format!("{url}/v1/responses"))
        .bearer_auth(chave)
        .json(&corpo(pedido))
        .send()
        .await
        .map_err(|erro| {
            if erro.is_timeout() {
                "A resposta demorou demais. Tente novamente.".to_string()
            } else {
                "Sem conexão com a OpenAI. Confira a internet.".to_string()
            }
        })?;
    let status = resposta.status().as_u16();
    if status != 200 {
        // Num erro, o código já basta: corpo ilegível não muda a mensagem.
        let dados: Value = resposta.json().await.unwrap_or(Value::Null);
        return Err(traduzir(status, &dados));
    }
    interpretar(&resposta.json().await.map_err(falha_de_leitura)?)
}

/// Mensagens próprias: o corpo devolvido pelo provedor não é mostrado nem registrado.
fn traduzir(status: u16, dados: &Value) -> String {
    let tipo = dados["error"]["type"].as_str().unwrap_or("");
    let codigo = dados["error"]["code"].as_str().unwrap_or("");
    let sem_credito = tipo == "insufficient_quota"
        || ["credit_balance", "spend_limit", "usage_limit"]
            .iter()
            .any(|trecho| codigo.contains(trecho));
    let texto = match status {
        401 => "A OpenAI recusou a chave. Confira ou cadastre outra.",
        403 => "A OpenAI não permitiu o acesso desta conta ou região.",
        404 => "Modelo indisponível para a sua conta.",
        429 if sem_credito => {
            "A sua conta da OpenAI está sem créditos ou atingiu o limite de gasto."
        }
        429 => "Limite de uso atingido. Espere um pouco e tente de novo.",
        400 => "A OpenAI não aceitou o pedido.",
        500..=599 => "A OpenAI está instável agora. Tente novamente.",
        _ => "A OpenAI devolveu um erro inesperado.",
    };
    texto.into()
}

fn interpretar(dados: &Value) -> Result<Resposta, String> {
    if dados["status"] != "completed" {
        return Err(match dados["incomplete_details"]["reason"].as_str() {
            Some("max_output_tokens") => "A resposta ficou grande demais e foi cortada.",
            Some("content_filter") => "A IA se recusou a melhorar esse pedido.",
            _ => "A IA não concluiu a resposta. Tente novamente.",
        }
        .into());
    }
    let parte = dados["output"]
        .as_array()
        .into_iter()
        .flatten()
        .filter(|item| item["type"] == "message")
        .filter_map(|item| item["content"].as_array())
        .flatten()
        .next_back()
        .ok_or("A IA não devolveu texto.")?;
    if parte["type"] == "refusal" {
        return Err("A IA se recusou a melhorar esse pedido.".into());
    }
    ler_resultado(parte["text"].as_str().ok_or("A IA não devolveu texto.")?)
}
