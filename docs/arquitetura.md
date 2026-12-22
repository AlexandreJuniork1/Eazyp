# Arquitetura

```mermaid
flowchart LR
  subgraph Desktop["Aplicativo Windows (Tauri 2)"]
    UI[Interface React] --> RS[Camada Rust]
  end
  RS -->|HTTP local| API[API NestJS]
  API --> IA[Motor de IA FastAPI]
  API --> PG[(PostgreSQL)]
  IA --> P[OpenAI e Anthropic]
```

As ligações do diagrama são o desenho planejado. Na Fase 1 os serviços sobem, mas ainda não
se comunicam.

## Mascote

A janela `mascote` é transparente, sem bordas e sempre visível. A camada Rust cuida da bandeja e
da posição (`posicao.rs`, `bandeja.rs`). O React desenha a expressão e recebe mudanças de estado
pelo evento `mascote:estado`. Hoje só `neutro` e `dormindo` têm gatilho real; um submenu presente
apenas em desenvolvimento permite testar os demais.

## Painel

A janela `painel` começa oculta e abre ao lado do mascote (`painel.rs`). As duas janelas carregam a
mesma página React, que escolhe o conteúdo pelo rótulo da janela. O envio do pedido é feito pelo Rust (abaixo).

| Componente | Responsabilidade |
|---|---|
| React | Telas e estados do mascote |
| Rust | Janelas, bandeja, atalhos e credenciais do Windows |
| NestJS | Regras de negócio, histórico e provedores |
| FastAPI | Operações de inteligência artificial |
| PostgreSQL | Histórico e configurações |

## Inteligência artificial

O aplicativo instalado chama a OpenAI ou a Anthropic diretamente; ele não usa a API NestJS, o motor Python nem
o Docker, que continuam no repositório para desenvolvimento e evolução futura.

```mermaid
flowchart LR
  Painel[Painel React] -->|comando melhorar| Rust[Rust / Tauri]
  Rust -->|lê a chave| Cofre[(Credenciais do Windows)]
  Rust -->|HTTPS| OpenAI[API da OpenAI]
  Rust -->|HTTPS| Anthropic[API da Anthropic]
```
