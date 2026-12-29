# Histórico de alterações

## 0.6.0 (2026-12-29)

- Flechada com escolhas: `Alt+Q` abre um menu para criar prompt, corrigir, resumir ou traduzir o texto selecionado.
- Botão de teclado ao lado do campo: abre o painel Atalhos, com todas as teclas e a troca da tecla da Flechada.
- A engrenagem foi separada em três abas: Roupinhas, Sobre você e IA.
- As roupinhas viraram cartões com desenho, e o próximo prêmio aparece no topo.
- Com a chave salva, a aba IA esconde os 3 passos até você clicar em "Trocar chave".
- Correção: uma flechada não apaga mais a chave ou o "Sobre você" digitado e ainda não salvo.

## 0.5.0 (2026-12-29)

- Flechada: selecione um texto em qualquer programa, aperte `Alt+Q`, e a raposa troca o texto pelo prompt pronto. O que você tinha copiado é devolvido.
- Olho da raposa: marque um pedaço da tela, e a raposa monta o prompt a partir da imagem.
- Raposa que te conhece: conte em "Sobre você" quem você é, e os prompts passam a usar isso quando ajuda.
- Raposa que evolui: ela ganha acessórios, flechas e comemorações conforme você usa; troque no "Guarda-roupa".
- Atualização automática: o Eazyp avisa quando sai uma versão nova e instala com um clique.
- A tecla da Flechada pode ser trocada ou desligada no ícone perto do relógio.
- O aplicativo ficou menor e gasta menos memória.

## 0.4.4 (2026-12-24)

- Ao fechar o resultado, o cursor volta para o campo do pedido.

## 0.4.3 (2026-12-22)

- O aviso de dado pessoal não envia mais o texto ao provedor anterior depois de uma troca, nem o texto antigo depois de uma correção.
- Teclado e leitor de tela: o foco acompanha a troca de telas e o aviso de dado pessoal; a cópia, o teste da chave e a espera são anunciados.
- A chave salva aparece como salva mesmo quando o teste dela falha.
- O ajuste digitado durante a geração não é mais apagado.
- Falha do Gerenciador de Credenciais é avisada como tal, em vez de pedir o cadastro da chave de novo.
- Uma falha ao aplicar o tamanho da raposa não fecha mais o aplicativo ao abrir.
- Os erros do aplicativo passam a ser gravados em `erros.log`, na pasta de registros do Eazyp.
- As chamadas ao Gemini e à OpenAI não seguem mais redirecionamentos, para a chave do Gemini não ir a outro endereço.

## 0.4.2 (2026-12-22)

- A IA monta o prompt mesmo quando o pedido é uma saudação, em vez de responder.
- O painel ficou quase opaco, para o texto ficar legível.

## 0.4.1 (2026-12-22)

- A raposa parada gasta bem menos processador.

## 0.4.0 (2026-12-22)

- A raposa ganhou expressões, reações e falas curtas (desligáveis na bandeja).
- A chave é testada ao salvar, e o erro oferece "Tentar de novo".
- Dica de ditado (Win+H) na configuração.
- "Mais ajustes": mais curto, mais formal, mais simples, com exemplos, em tópicos.
- Voltar à versão anterior do prompt.
- Depois de copiar, atalhos para ChatGPT, Gemini e Claude.
- Aviso antes de enviar CPF, cartão ou telefone.

- Removidos a API, o motor de IA em Python, o PostgreSQL e o Docker, que o aplicativo não usava.

## 0.3.0 (2026-12-22)

- Atalho `Ctrl+Shift+Espaço` abre o campo de qualquer lugar.
- A raposa volta ao lugar onde você a deixou.
- Botão X para desistir de uma geração.

## 0.2.1 (2026-12-22)

- O campo acompanha a raposa quando você a arrasta.

### Corrigido

- Apertar Enter várias vezes não faz mais de um pedido ao mesmo tempo (cada um é cobrado).
- O painel tem o tamanho do que está mostrando: erro e aviso não aparecem mais cortados.
- O painel não volta para junto da raposa quando muda de altura.
- Um erro num pedido novo não apaga o resultado anterior.
- Refazer e Ajustar usam o pedido que gerou o resultado, mesmo que o campo tenha mudado.
- A raposa não sai da tela ao aumentar de tamanho.
- Esconder pelo ícone perto do relógio esconde o painel junto.
- Digitar durante a espera não apaga o aviso de que o prompt está sendo gerado.
- Aviso mais claro quando a resposta da IA não pode ser lida.

### Mudado

- Um X fecha o resultado; o campo volta limpo se você não tiver escrito um texto novo.
- Enter em "Quer mudar algo?" envia o ajuste.
- A borda do campo fica mais forte quando ele está ativo, e há mais área para arrastar o painel.
- A espera pela OpenAI e pela Anthropic ficou mais curta antes de desistir.

### Removido

- Opção "Gemini Helium" da lista de modelos.

## 0.2.0 (2026-12-22)

### Mudado

- Painel virou só um campo transparente com uma seta, sem janela nem cor. O resultado abre num cartão.
- Prompt de projeto agora traz especialista, pontos a considerar e o que entregar.
- Pedido genérico agora vira um prompt que manda a sua IA perguntar o que falta, uma coisa por vez.

### Removido

- Campo "Seu objetivo", marcas de [preencher] e a lista de perguntas dentro do Eazyp.

## 0.1.0 (2026-12-22)

### Adicionado

- Painel redesenhado, com explicação dos campos, exemplo pronto e passo a passo da chave gratuita.
- Painel abre sozinho no primeiro uso; nova tentativa automática quando o Gemini falha.
- Gemini com raciocínio curto, Flash-Lite como padrão e contador de segundos na espera.
- Painel enxuto, com configuração na engrenagem, e instruções à IA baseadas em pesquisa com fontes.
- Provedor Google Gemini, que tem plano gratuito.
- Selos animados por estado, gestos ocasionais e reações variadas ao clique.
- Melhoria de prompts com a OpenAI ou o Claude, com chave própria guardada no Windows, ajuste e nova versão.
- Painel de prompts aberto pelo clique no mascote, com validação dos campos e opções.
- Tamanho do mascote ajustável e lembrado; tamanho padrão menor.
- Animações de respiração, piscada, espiada, pulo e reação ao mouse.
- Mascote flutuante com janela transparente, arraste e oito expressões.
- Ícone na bandeja: mostrar, ocultar, posicionar nos cantos e sair.
- Base do aplicativo desktop com Tauri 2, React, TypeScript, Vite e Tailwind CSS.
- API NestJS com `/saude` e documentação Swagger.
- Motor de IA em FastAPI com `/saude`.
- Docker Compose, verificações no GitHub Actions e documentação inicial.
