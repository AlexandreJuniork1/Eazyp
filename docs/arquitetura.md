# Arquitetura

## O que o aplicativo instalado usa

```mermaid
flowchart LR
  subgraph App["Eazyp no Windows (Tauri 2)"]
    UI[Telas em React] -->|comandos| Rust[Camada Rust]
  end
  Rust -->|guarda e lê a chave| Cofre[(Gerenciador de Credenciais)]
  Rust -->|HTTPS| G[Google Gemini]
  Rust -->|HTTPS| O[OpenAI]
  Rust -->|HTTPS| A[Anthropic]
```

Não há servidor próprio nem banco de dados. Cada pessoa usa a própria chave.

| Parte | Responsabilidade |
|---|---|
| React | Painel, mascote e expressões |
| Rust | Janelas, bandeja, posição, chave e chamadas à IA |

## Mascote

A janela `mascote` é transparente, sem bordas e sempre visível. O Rust cuida da bandeja e da posição
(`bandeja.rs`, `posicao.rs`, `tamanho.rs`). O React desenha a cabeça, o selo e o movimento de cada
estado, recebido pelo evento `mascote:estado`. No uso normal aparecem `neutro`, `processando`,
`concluido`, `erro` e `dormindo`; os demais podem ser testados no menu de desenvolvimento.

## Painel

A janela `painel` começa oculta e abre ao lado do mascote (`painel.rs`). No primeiro uso, sem chave
cadastrada, ela abre sozinha.

## Chamada ao Gemini

O Rust usa a Interactions API com `store: false` e resposta em JSON. Em erro de sobrecarga (5xx) ou
de limite (429) ele tenta de novo, até três vezes, com pausas e o modelo leve. Cada tentativa espera no máximo 45 segundos.

## Planejado, fora do aplicativo instalado

`apps/api` (NestJS), `services/motor-ia` (FastAPI) e o `docker-compose.yml` são a base para recursos
futuros, como histórico. Hoje o aplicativo não os chama.
