# Decisões técnicas

| Decisão | Motivo |
|---|---|
| Uso pessoal e portfólio, serviços via Docker | O instalador leva só o desktop. Distribuir a terceiros exigiria outra arquitetura. |
| A chave de IA sai do Windows pela camada Rust e vai à API a cada requisição (Fase 4) | Um contêiner não lê o Gerenciador de Credenciais; assim a chave não passa pelo React, banco ou log. |
| Sem Redis, LangChain, LangGraph ou pgvector por enquanto | Só entram quando houver uso real. |
| Sem npm workspaces nem pacote de contratos | Ainda não há código compartilhado. |
| ESLint no TypeScript e Ruff no Python | Um analisador por linguagem. |
| Repositório dentro do OneDrive | Escolha do autor. `node_modules`, `target` e `.venv` podem deixar a sincronização lenta. |

## Alternativas consideradas para os serviços

- **Docker local (escolhida):** fiel à pilha planejada, mas exige Docker na máquina.
- **Serviços embutidos no instalador:** app independente, porém exigiria SQLite e empacotar Node e Python.
- **Backend hospedado:** app leve, com custo mensal e chaves trafegando pela internet.

## Pendências de segurança antes da Fase 4

A API não autentica chamadas. Antes de ela receber a chave de IA, a camada Rust deve gerar um token
de sessão exigido em todas as rotas, e a API deve validar os cabeçalhos `Origin` e `Host`.
Sem isso, uma página aberta no navegador poderia usar a API local.
