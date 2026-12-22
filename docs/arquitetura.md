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
mesma página React, que escolhe o conteúdo pelo rótulo da janela. O envio do pedido será ligado à
API na Fase 4.

| Componente | Responsabilidade |
|---|---|
| React | Telas e estados do mascote |
| Rust | Janelas, bandeja, atalhos e credenciais do Windows |
| NestJS | Regras de negócio, histórico e provedores |
| FastAPI | Operações de inteligência artificial |
| PostgreSQL | Histórico e configurações |
