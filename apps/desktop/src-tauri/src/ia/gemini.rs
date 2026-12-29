//! Chamada ao Google Gemini (Interactions API), sem guardar o pedido para consulta posterior.

use std::time::Duration;

use serde_json::{Value, json};

use super::{Pedido, Resposta, falha_de_leitura, instrucoes, ler_resultado, mensagem};

pub const URL_DA_API: &str = "https://generativelanguage.googleapis.com";
const MODELO_RESERVA: &str = "gemini-3.5-flash-lite";
const TENTATIVAS: u32 = 3;
const PAUSA_MS: u64 = if cfg!(test) { 1 } else { 2_000 };

fn corpo(pedido: &Pedido) -> Value {
    let entrada = match &pedido.imagem {
        Some(imagem) => json!([
            { "type": "text", "text": mensagem(pedido) },
            { "type": "image", "data": imagem, "mime_type": "image/png" }
        ]),
        None => json!(mensagem(pedido)),
    };
    json!({
        "model": pedido.modelo,
        "store": false,
        "system_instruction": instrucoes(pedido),
        "input": entrada,
        // Raciocínio curto: reescrever um prompt não precisa de mais, e a espera cai.
        "generation_config": { "max_output_tokens": 16_000, "thinking_level": "low" },
        "response_format": {
            "type": "text",
            "mime_type": "application/json",
            "schema": super::esquema()
        }
    })
}

pub async fn chamar(url: &str, chave: &str, pedido: &Pedido) -> Result<Resposta, String> {
    let cliente = reqwest::Client::builder()
        .timeout(Duration::from_secs(45))
        // Sem redirecionamento: a chave nunca segue para outro endereço.
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .map_err(|_| "Não foi possível preparar a conexão.".to_string())?;
    // Sobrecarga (5xx) e limite (429, contado por modelo) são comuns no plano gratuito:
    // tenta de novo, até três vezes, no modelo leve.
    let mut corpo = corpo(pedido);
    let mut tentativas = 1;
    loop {
        let resposta = cliente
            .post(format!("{url}/v1beta/interactions"))
            .header("x-goog-api-key", chave)
            .header("Api-Revision", "2026-05-20")
            .json(&corpo)
            .send()
            .await
            .map_err(|erro| {
                if erro.is_timeout() {
                    "A resposta demorou demais. Tente novamente.".to_string()
                } else {
                    "Sem conexão com o Google. Confira a internet.".to_string()
                }
            })?;
        let status = resposta.status().as_u16();
        if status == 200 {
            return interpretar(&resposta.json().await.map_err(falha_de_leitura)?);
        }
        // Num erro, corpo ilegível não pode impedir a nova tentativa.
        let dados: Value = resposta.json().await.unwrap_or(Value::Null);
        let limite_de_outro_modelo = status == 429 && corpo["model"] != MODELO_RESERVA;
        let passageiro = (500..=599).contains(&status) || limite_de_outro_modelo;
        if tentativas >= TENTATIVAS || !passageiro {
            return Err(traduzir(status, &dados));
        }
        // Espera crescente (2 s, 4 s): repetir na hora costuma cair na mesma sobrecarga.
        tokio::time::sleep(Duration::from_millis(PAUSA_MS * tentativas as u64)).await;
        tentativas += 1;
        corpo["model"] = json!(MODELO_RESERVA);
    }
}

/// Mensagens próprias: o corpo devolvido pelo provedor não é mostrado nem registrado.
fn traduzir(status: u16, dados: &Value) -> String {
    // O Google também usa 400 para chave inválida.
    // O erro pode vir solto ou dentro de uma lista.
    let raiz = if dados.is_array() { &dados[0] } else { dados };
    let chave_invalida = raiz["error"]["message"]
        .as_str()
        .is_some_and(|m| m.contains("API key"));
    let texto = match status {
        400 | 401 if chave_invalida => "O Google recusou a chave. Confira ou cadastre outra.",
        401 => "O Google recusou a chave. Confira ou cadastre outra.",
        402 => "A sua conta do Google está sem saldo.",
        403 => "O Google não permitiu o acesso. Confira a chave no AI Studio.",
        404 => "Modelo indisponível para a sua conta.",
        429 => "Limite gratuito atingido. Espere um pouco ou tente amanhã.",
        400 => "O Google não aceitou o pedido.",
        500..=599 => "O Gemini está instável agora. Tente novamente.",
        _ => "O Gemini devolveu um erro inesperado.",
    };
    // O código ajuda a diagnosticar sem expor o corpo da resposta.
    format!("{texto} (código {status})")
}

fn interpretar(dados: &Value) -> Result<Resposta, String> {
    match dados["status"].as_str() {
        Some("completed") => {}
        Some("incomplete") => return Err("A resposta ficou grande demais e foi cortada.".into()),
        _ => return Err("A IA não concluiu a resposta. Tente novamente.".into()),
    }
    let texto: String = dados["steps"]
        .as_array()
        .into_iter()
        .flatten()
        .filter(|passo| passo["type"] == "model_output")
        .filter_map(|passo| passo["content"].as_array())
        .flatten()
        .filter_map(|parte| parte["text"].as_str())
        .collect();
    if texto.is_empty() {
        return Err("A IA não devolveu texto.".into());
    }
    ler_resultado(&texto)
}
