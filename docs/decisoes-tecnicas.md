# Decisões técnicas

| Decisão | Motivo |
|---|---|
| Uso pessoal e portfólio, serviços via Docker | O instalador leva só o desktop. Distribuir a terceiros exigiria outra arquitetura. |
| A chave de IA sai do Windows pela camada Rust e vai à API a cada requisição (Fase 4) | Um contêiner não lê o Gerenciador de Credenciais; assim a chave não vai para banco nem log. Ela é digitada no painel, mas o React não consegue lê-la de volta. |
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

## IA chamada direto pelo aplicativo

**Decisão:** o Rust chama a OpenAI ou a Anthropic. Para a Anthropic usa o SDK oficial (`anthropic`, ainda em beta), usando a chave
de cada usuário.

**Motivo:** quem baixa o Eazyp não precisa instalar Docker, Node ou Python, e não há servidor para
pagar. Substitui, no aplicativo instalado, o caminho pela API local descrito acima.

**Consequências:** a chave fica no Gerenciador de Credenciais e a interface só sabe se ela existe.
Os modelos são uma lista fixa, porque os parâmetros aceitos mudam de um modelo para outro. Opus e
Sonnet usam o modelo reserva do servidor quando há recusa. O Claude Opus 5.6 exige retenção de
dados de 30 dias na Anthropic.

**OpenAI:** não há SDK oficial para Rust, então a Responses API é chamada por HTTP (`reqwest`), com
`store: false` para a OpenAI não guardar o pedido.

**Gemini:** incluído por ter plano gratuito, chamado pela Interactions API com `store: false`. No
plano gratuito o Google usa o conteúdo enviado, por isso o painel avisa.
