# Eazyp: como o projeto foi construído

Registro do caminho, do primeiro passo à versão 0.6.0: o que foi feito, com quais ferramentas e
quais problemas apareceram.

## 1. A ideia

Quem pede a uma IA "faz um post" recebe um texto genérico. O Eazyp é um app para Windows que recebe
o pedido curto e devolve um pedido completo, pronto para colar na IA que a pessoa já usa. Uma raposa
fica na tela e abre o campo.

## 2. Ferramentas usadas

| Para | Ferramenta |
|---|---|
| Janelas, bandeja, atalho e instalador | Tauri 2 e Rust |
| Telas | React 19, TypeScript, Vite e Tailwind CSS 4 |
| Formulário e validação | react-hook-form e zod |
| Testes | Vitest, React Testing Library e `cargo test` |
| Análise de código | ESLint, Clippy e rustfmt |
| Instalador | NSIS, gerado pelo Tauri |
| Publicação | Git, GitHub e GitHub Actions |
| Vídeo do tutorial | ffmpeg para gravar e montar, `edge-tts` para a narração |

## 3. Preparar o computador

1. Instalar o Node.js 24.
2. Instalar o Rust pelo `rustup` (1.94.1 ou mais novo).
3. Instalar o Visual Studio Build Tools 2022 com "Desenvolvimento para desktop com C++".
4. Conferir o WebView2 (já vem no Windows 11).

## 4. Fase 1: a base

Repositório criado com o aplicativo Tauri em `apps/desktop`: React, Tailwind, configuração da janela,
permissões, ícones e verificações automáticas no GitHub. O plano inicial também tinha uma API em
NestJS, um motor em Python (FastAPI), PostgreSQL e Docker. Nada disso chegou a ser usado pelo app e
foi removido depois: quem baixa não precisa instalar nada além do Eazyp.

## 5. Fase 2: a raposa

- Janela transparente, sem bordas e sempre visível.
- Arraste, tamanho pela roda do mouse e posição lembrada.
- Ícone na bandeja com menu.
- Expressões, gestos, reações e falas curtas em um balão.

## 6. Fase 3: o painel

Segunda janela, aberta ao lado da raposa pelo clique ou por `Ctrl+Shift+Espaço`. Começou como um
formulário com vários campos e terminou em um campo e uma seta: cada opção a mais era um motivo para
a pessoa desistir.

## 7. Fase 4: a ligação com as IAs

As chamadas saem do Rust, direto para o provedor, com a chave de cada pessoa. Não há servidor do Eazyp.

| Provedor | Como é chamado |
|---|---|
| Google Gemini (padrão, tem plano gratuito) | Interactions API por HTTP, com `store: false` |
| OpenAI | Responses API por HTTP (`reqwest`), com `store: false` |
| Anthropic | SDK `anthropic` para Rust |

O caminho de um pedido:

1. A pessoa escreve e aperta Enter.
2. A tela valida o texto e avisa se houver CPF, cartão ou telefone.
3. O Rust lê a chave no Gerenciador de Credenciais do Windows.
4. O Rust envia o pedido com a instrução de como montar o prompt.
5. A resposta é conferida e mostrada, com o botão **Copiar**.

A instrução foi ajustada várias vezes, com base em [pesquisa nos guias dos
provedores](docs/pesquisa-prompts.md): pedido genérico manda a IA de destino perguntar o que falta;
pedido completo vai direto; o prompt precisa fazer sentido para uma IA que não viu a conversa.

## 8. Instalador e publicação

1. `npm run tauri build` gera o instalador NSIS.
2. `verificacoes.yml` roda testes e análise a cada envio para a `main`.
3. Uma tag `vX.Y.Z`, igual à versão do `tauri.conf.json`, dispara o `publicar.yml`.
4. O GitHub gera o `Eazyp-Instalador.exe` e anexa à versão, com as notas de `docs/notas-da-versao.md`.
5. O arquivo baixado é conferido pelo SHA-256 antes de instalar.

## 9. Versões

| Versão | O principal |
|---|---|
| 0.1.0 | Primeira versão para baixar |
| 0.2.0 | Campo transparente e perguntas feitas pela IA de destino |
| 0.3.0 | Atalho, lugar salvo e cancelamento |
| 0.4.0 | Expressões e falas da raposa, mais ajustes, teste da chave |
| 0.4.2 | Menos uso de processador e painel legível |
| 0.4.3 | Correções de segurança, teclado e registro de erros |
| 0.4.4 | O cursor volta ao campo ao fechar o resultado |
| 0.5.0 | Flechada, olho da raposa, perfil, evolução e atualização automática |
| 0.6.0 | Flechada com escolhas, painel Atalhos e engrenagem em abas |

Lista completa em [CHANGELOG.md](CHANGELOG.md).

## 10. Problemas que apareceram

| Problema | Solução |
|---|---|
| Vários Enter geravam várias chamadas | Trava imediata no envio |
| A IA respondia a uma saudação em vez de montar o prompt | Instrução corrigida |
| Raposa parada gastava 4,6% de um núcleo | Animações com número fixo de repetições (0,49%) |
| Publicação demorada | Cache do Rust no GitHub Actions |
| Chave do Gemini podia seguir um redirecionamento | Redirecionamentos desligados |

## 11. Cuidados de segurança

- A chave fica só no Gerenciador de Credenciais do Windows.
- A tela só sabe se a chave existe.
- Toda comunicação externa usa HTTPS.
- O app não executa nada que a IA devolve.

## 12. Pendências

- O instalador não tem assinatura digital.
- Histórico de pedidos e iniciar junto com o Windows.
- Licença ainda não definida.
