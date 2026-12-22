# Decisões técnicas

| Decisão | Motivo |
|---|---|
| Só o aplicativo desktop, sem servidor nem banco | Quem baixa não precisa instalar Docker, Node ou Python. A API, o motor em Python e o PostgreSQL planejados nunca foram usados e saíram do repositório. |
| Sem npm workspaces nem pacote de contratos | Há um único aplicativo. |
| ESLint no TypeScript e Clippy no Rust | Um analisador por linguagem. |
| Repositório dentro do OneDrive | Escolha do autor. `node_modules` e `target` podem deixar a sincronização lenta. |

## IA chamada direto pelo aplicativo

**Decisão:** o Rust chama a OpenAI ou a Anthropic. Para a Anthropic usa o SDK oficial (`anthropic`, ainda em beta), usando a chave
de cada usuário.

**Motivo:** quem baixa o Eazyp não precisa instalar Docker, Node ou Python, e não há servidor para
pagar.

**Consequências:** a chave fica no Gerenciador de Credenciais e a interface só sabe se ela existe.
Os modelos são uma lista fixa, porque os parâmetros aceitos mudam de um modelo para outro. Opus e
Sonnet usam o modelo reserva do servidor quando há recusa. O Claude Opus 5.6 exige retenção de
dados de 30 dias na Anthropic.

**OpenAI:** não há SDK oficial para Rust, então a Responses API é chamada por HTTP (`reqwest`), com
`store: false` para a OpenAI não guardar o pedido.

**Gemini:** incluído por ter plano gratuito, chamado pela Interactions API com `store: false`. No
plano gratuito o Google usa o conteúdo enviado, por isso o painel avisa.
