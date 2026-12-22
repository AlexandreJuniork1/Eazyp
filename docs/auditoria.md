# Auditoria do Eazyp

Direção do dono: o mais minimalista possível. Só o campo com a seta, transparente, sem cor, camuflado. Botões de estilo ficam. Provedor atrás de um botão.

Caminhos relativos a `apps/desktop`. CONFIRMADO = achado confirmado na revisão. HIPÓTESE = falta confirmar. Esforço (estimativa): P pequeno, M médio, G grande.

## Grave

**A1. Enter durante a geração faz 2 chamadas pagas.** CONFIRMADO · P
Onde: `Painel.tsx` (`requestSubmit` ignora o botão desativado).
Correção: trava com `useRef`.

**A2. Erro e status aparecem cortados.** CONFIRMADO · M
Onde: janela de 150px com `overflow-hidden`.
Correção: medir o conteúdo e passar a altura ao Rust.

**A3. Não dá para cancelar a geração.** CONFIRMADO · M
Onde: chamadas aos provedores (limite de 180s; Anthropic repete 1 vez).
Correção: botão ou Esc para cancelar e limite menor.

**A4. Raposa pode sair da tela ao crescer no canto superior esquerdo.** CONFIRMADO · P
Onde: `tamanho.rs:64`.
Correção: limitar à área útil.

## Média

**A5. Sem chave, ainda dá para enviar.** CONFIRMADO · P
Onde: painel.
Correção: desativar o envio e pedir a chave.

**A6. Salvar a chave não confirma nada.** CONFIRMADO · P
Onde: configuração do provedor.
Correção: aviso curto "salva".

**A7. Espera sem indicação clara; digitar apaga o status.** CONFIRMADO · P
Onde: painel.
Correção: indicador discreto e fixo até terminar.

**A8. Enter em "Quer mudar algo?" não faz nada.** CONFIRMADO · P
Onde: campo de ajuste.
Correção: Enter envia, com a trava de A1.

**A9. Mensagem de erro enganosa.** CONFIRMADO · P
Onde: `gemini.rs`, `openai.rs` (falha ao ler a resposta vira `Null`).
Correção: informar a falha de leitura.

**A10. Painel arrastado volta para junto da raposa ao mudar de altura.** CONFIRMADO · P
Onde: `painel.rs:62`. Atenção: A2 faz isso acontecer mais.
Correção: manter a posição escolhida.

**A11. Quase não dá para arrastar.** CONFIRMADO · P
Onde: `data-tauri-drag-region` só nas bordas.
Correção: ampliar a área de arraste.

**A12. Área transparente pode bloquear cliques.** HIPÓTESE · M
Onde: janela do painel.
Correção: janela do tamanho do conteúdo (junto com A2). O Tauri não deixa o clique atravessar só parte da janela ([issue 6164](https://github.com/tauri-apps/tauri/issues/6164)).

## Leve

**A13. Vidro pouco legível em fundo claro (contraste perto de 2,7:1).** CONFIRMADO · P
É o preço da camuflagem.
Correção: manter; fundo mais opaco só com `prefers-reduced-transparency`.

**A14. Campo sem foco visível.** CONFIRMADO · P
Correção: borda neutra e fina no foco, sem cor.

**A15. Cartões só fecham por Esc ou pela raposa.** CONFIRMADO · P
Correção: X discreto nos cartões.

**A16. Roda do mouse redimensiona e grava a cada passo.** CONFIRMADO · P
Onde: `Mascote.tsx:46`, `tamanho.rs`. Engasgo é HIPÓTESE.
Correção: acumular e gravar só quando parar.

**A17. Barra de rolagem com setas no campo longo.** CONFIRMADO · P
Correção: esconder a barra; o campo cresce com o texto (`field-sizing`, ver MDN).

## Decisão pendente

Foi sugerido tirar a engrenagem do painel. Isso bate de frente com o pedido de ter um botão para o provedor. **Recomendação:** manter um botão, bem discreto.

## Ideias de visual

- Manter transparência pura. O [acrylic](https://learn.microsoft.com/en-us/windows/apps/design/style/acrylic) pinta o fundo e vira cor sólida sem foco.
- Entrada suave de 150 a 200ms com `@starting-style`.
- Há relato de áreas pretas no Windows 10 ([issue 15947](https://github.com/tauri-apps/tauri/issues/15947)), não verificado.

## Ordem sugerida

1. A1, A4, A9.
2. A2 com A10 e A12.
3. O restante.

## Julgamento

Conferido por leitura do código. O app não foi aberto e os testes não foram executados.

### Auditoria

| Item | Veredito | Motivo |
|---|---|---|
| A1 | PROCEDE | `requestSubmit` envia mesmo com o botão desativado. A trava deve ficar dentro de `pedir()`, para cobrir também Refazer e Ajustar. |
| A2 | PROCEDE | 150px não comportam campo longo, estilos e erro. Medir um elemento interno, não o `<main>` (`h-screen`). |
| A3 | PROCEDE (só o limite) | Reduzir os 180s de OpenAI e Anthropic (o Gemini já usa 45s por tentativa). Botão de cancelar fica para depois. |
| A4 | PROCEDE | `aplicar` em `tamanho.rs` não limita a posição à área útil. |
| A5 | NÃO VALE A PENA | A configuração já abre sozinha sem chave e o erro é claro. |
| A6 | NÃO VALE A PENA | Salvar volta ao campo, e a configuração passa a dizer "Sua chave está salva". |
| A7 | PROCEDE (parcial) | Segundos e raposa já indicam a espera. O defeito é o `onChange` apagar o status durante a geração. |
| A8 | PROCEDE | O campo de ajuste está fora de um formulário e não trata Enter. |
| A9 | PROCEDE (leve) | `unwrap_or(Value::Null)` esconde falha de leitura. Tratar só no status 200, para não perder a nova tentativa em 5xx. |
| A10 | PROCEDE | `ajustar_painel` sempre chama `posicionar`. Com altura dinâmica, manter a posição e só limitar à tela. |
| A11 | PROCEDE | Só a borda de 6px da barra arrasta. A permissão de arraste já existe. |
| A12 | PROCEDE (junto com A2) | A área vazia existe pela geometria. O bloqueio de clique continua hipótese. |
| A13 | NÃO VALE A PENA | A camuflagem é escolha do dono. |
| A14 | PROCEDE | O CSS remove o contorno do campo e não há `focus-within` na barra. |
| A15 | PROCEDE (junto com V3) | Falta um X discreto no resultado. A configuração já tem "Voltar ao pedido". |
| A16 | NÃO VALE A PENA | Grava um arquivo minúsculo; engasgo não demonstrado. |
| A17 | NÃO VALE A PENA | O campo já cresce (`field-sizing-content`) e a barra já é fina. |

### Vilão

| Item | Veredito | Motivo |
|---|---|---|
| V1 | PROCEDE | `features/painel/Painel.tsx:98`: pedido novo que falha perde o resultado anterior. Restaurar na falha. |
| V2 | PROCEDE | Refazer usa o campo atual. Guardar o pedido que gerou o resultado. |
| V3 | PROCEDE | Nada limpa o resultado; o X resolve. |
| V4 | PROCEDE (painel) | Ocultar pela bandeja deve esconder o painel também. Salvar a posição fica para depois. |
| V5 | NÃO VALE A PENA | Texto e chave são da própria pessoa, sem ferramentas; o efeito fica no próprio resultado. |
| V6 | PROCEDE | As instruções só exigem especialista e pontos em projeto ou trabalho complexo. Corrigir o README. |
| V7 | NÃO VALE A PENA | `contents: write` é necessário para criar a versão. Fixar SHA e separar jobs depois. |
| V8 | PROCEDE (só o nome) | Aviso de troca de modelo atrapalha o leigo. "Gemini Helium" não tem descrição nos docs: descrever com fonte ou tirar. |

Decisão pendente: manter a engrenagem, discreta (pedido do dono).

### Publicação

**Ainda não.** Publicar depois de corrigir A1 (chamada paga em dobro), A2 (erro cortado), V1 e V2 (resultado perdido ou misturado). O `CHANGELOG.md` já traz a 0.2.0; se a tag `v0.2.0` já saiu, subir a versão antes.

### Corrigir agora, nesta ordem

1. A1: trava de envio.
2. A2 + A10 + A12: altura pelo conteúdo, sem pular de lugar.
3. V1 + V2: preservar o resultado e o pedido que o gerou.
4. V3 + A15: X no resultado.
5. A4: raposa dentro da tela.
6. A8 + A7: Enter no ajuste e status fixo.
7. V4: ocultar o painel junto.
8. A14 e A11: foco visível e área de arraste.
9. A3 e A9: limite de espera e erro de leitura.
10. V6 e V8: README e "Gemini Helium".
