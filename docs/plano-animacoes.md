# Plano: mascote do Eazyp mais vivo

Este documento é só um plano. Nenhum código foi alterado, nada foi instalado e nada foi executado no app.

Legenda usada no texto:

- **[Fato]**: verificado em fonte oficial, com link.
- **[Código]**: observado no código ou nas imagens do projeto.
- **[Estimativa]**: opinião ou proposta, ainda sem medição.

## 1. Resumo e recomendação

- Dá para deixar a raposa bem mais viva **sem instalar nada**: CSS, a Web Animations API e selos separados em SVG. **[Estimativa]**
- Para expressões de verdade (sobrancelhas, olhos, orelhas), é preciso arte nova em camadas. A recomendação é **SVG em camadas**, sem Rive nem Lottie.
- O balão de fala deve ser uma **janela separada**, que nunca captura o mouse.
- **Comece pela Etapa A1**, que não depende de resposta. A **Etapa A2** vem em seguida, assim que o dono decidir os itens 5 e 6 da seção 10. Ambas usam só a arte atual.
- As etapas deste plano se chamam A1 a A7, para não confundir com a "Fase 3" do projeto, que é o painel.

## 2. O que existe hoje e o que limita

Tudo nesta seção é **[Código]**.

1. **Na prática há só duas caras**: olhos bravos abertos e olhos fechados sorrindo. O resto é a mesma cabeça com um selo desenhado dentro do PNG.
   - `dormindo.png` está com os olhos **abertos**.
   - `alerta.png` está **sorrindo**, de olhos fechados.
   - Nas imagens com selo, a orelha direita foi danificada pelo recorte. `alerta` e `dormindo` parecem cortadas na borda esquerda.
   - O enquadramento varia entre as imagens. Pode haver um pequeno salto lateral na troca de estado; é preciso conferir visualmente.
2. **Estados não voltam sozinhos.** Só `neutro` adormece e só `dormindo` acorda. `concluido`, `alerta` e `erro` ficam presos até chegar outro evento.
3. **O pulo pode ser cortado.** O `onAnimationEnd` do contêiner em `Mascote.tsx` também recebe o fim da animação `surgir` da imagem, que é filha dele.
4. **Movimento reduzido está incompleto.** O hover (escala e rotação) e o piscar por JavaScript continuam ativos. Além disso, com `.pular { animation: none }` o evento de fim não dispara e `pulando` fica preso em `true`.
5. **Resolução baixa.** As imagens têm 145 px. O tamanho máximo é 192 px lógicos, ou 288 px físicos com escala de 150% do Windows. Nesses casos a imagem borra.
6. **Animação contínua.** `respirar` e `espiar` rodam sem parar, inclusive dormindo (`roncar`).
7. **Clique.** O clique só faz a raposa pular. O painel ficou para a Fase 3, então não é defeito. Nenhuma frase de clique deve prometer o painel.

O zip `PromptPet_Assets_Windows.zip` tem ainda 5 ângulos de corpo inteiro, 8 cenas de ação com notebook e selos, badges e a folha monocromática aprovada. O próprio README do zip avisa que são recortes de folha gerada por IA e podem precisar de limpeza.

- **Dá para usar:** as cenas de ação como poses ocasionais, depois de limpeza. Elas têm só cerca de 131 px de altura, incluem corpo e notebook, e a cabeça ficaria minúscula a 88 px. **[Estimativa]**
- **Não dá:** montar animação quadro a quadro com os ângulos. São 5 vistas soltas, sem quadros intermediários.

## 3. Técnicas possíveis

| Técnica | Peso | Licença | Esforço | Arte nova exigida |
|---|---|---|---|---|
| CSS e Web Animations API | zero (já no WebView2) | nativo | P | nenhuma |
| Sprites (folha PNG/WebP com `steps()`) | só as imagens | nativo | P no código, G na arte | todos os quadros, redesenhados com consistência |
| SVG em camadas + CSS | poucos KB | nativo | M no código, M/G na arte | redesenho vetorial em camadas |
| Rive (`@rive-app/canvas-lite`) | WASM ~940 KB + JS ~515 KB sem compressão | runtime MIT; editor com plano | M/G | arte vetorial com rig no editor Rive |
| Lottie (`lottie-web`) | 168 KB (`light`) a 306 KB (completo), minificado | MIT | M | animações feitas em After Effects ou similar |
| dotLottie (`@lottiefiles/dotlottie-web`) | WASM, tamanho **não verificado** | MIT | M | arquivos `.lottie` |
| Canvas 2D próprio | zero | nativo | M/G | quadros ou peças |

P, M e G são tamanhos relativos de esforço (**[Estimativa]**).

Fatos:

- Rive: o repositório do runtime é MIT ([rive-wasm](https://github.com/rive-app/rive-wasm)).
- Rive: no plano grátis, o arquivo exportado **mostra uma tela de abertura da Rive**; sem ela, é preciso plano pago a partir de US$ 9 por pessoa por mês ([preços](https://rive.app/pricing), consultado em 22/12/2026).
- Rive: por padrão o `rive.wasm` é baixado do unpkg; dá para hospedar junto do app ([documentação](https://rive.app/docs/runtimes/web/preloading-wasm)). `canvas-lite` é o menor pacote ([comparação](https://rive.app/docs/runtimes/web/canvas-vs-webgl)). Tamanhos da versão 2.61.0: [jsDelivr](https://data.jsdelivr.com/v1/packages/npm/@rive-app/canvas-lite@2.61.0?structure=flat).
- WASM no Tauri pede `'wasm-unsafe-eval'` no `script-src` ([Tauri CSP](https://v2.tauri.app/security/csp/)). A CSP atual do app não permite isso nem acesso ao unpkg (**[Código]**).
- Lottie: [lottie-web](https://github.com/airbnb/lottie-web) é MIT; tamanhos da versão 5.13.0 em [jsDelivr](https://data.jsdelivr.com/v1/packages/npm/lottie-web@5.13.0?structure=flat). [dotlottie-web](https://github.com/LottieFiles/dotlottie-web) também é MIT.
- Para desempenho, animar preferencialmente `transform` e `opacity` ([web.dev](https://web.dev/articles/animations-guide)).

**Por que SVG em camadas** (**[Estimativa]**): o desenho é de traço monocromático, fica nítido em qualquer tamanho, não exige dependência nem mudança de CSP, e cada peça pode ser animada e testada no próprio React. Rive só compensa se o dono quiser animação esquelética feita num editor visual.

Importante: a licença das bibliotecas não cobre a **arte**. Quem desenhar as camadas precisa entregar o direito de uso.

## 4. Expressões e animações por estado

### 4.1 Com a arte atual (Etapa A2)

Base: usar apenas as cabeças `neutra` (olhos abertos) e `concluida` (olhos fechados), que têm o mesmo enquadramento. Os selos (`?`, `...`, `!`, `zZ`, aviso, check) passam a ser uma camada própria em SVG, desenhada acima da cabeça. Assim eles podem se mexer e ganhar cor.

| Estado | Cabeça | Movimento | Selo | Duração e retorno |
|---|---|---|---|---|
| neutro | aberta, pisca | respiração lenta; de vez em quando inclina, sacode ou pula de leve | nenhum | dorme após 5 min (como hoje) |
| focado | aberta, pisca pouco | aproxima 3% e fica quieta | `</>` pulsa uma vez | volta a neutro em 30 s sem novo evento |
| pensando | aberta | inclina devagar de um lado ao outro | `?` flutuando | até o evento seguinte; o tempo limite vem da operação real |
| processando | aberta | balanço curto e ritmado | três pontos em sequência | até o evento seguinte; o tempo limite vem da operação real |
| concluido | fechada | um pulo com amassa e estica | check | 4 s, volta a neutro |
| alerta | aberta | duas sacudidas curtas, depois parada | `!` | 6 s de movimento; o selo fica até interação |
| erro | aberta | encolhe e abaixa, sem tremer em repetição | triângulo | selo fica até interação |
| dormindo | **fechada** (mantém um leve sorriso até haver arte nova) | respiração bem lenta, leve inclinação | `zZ` subindo, com pausas | acorda com o mouse |

A interface não decide sozinha que uma operação falhou: erro e tempo limite chegam como evento.

Reações extras, sem arte nova:

- **Arrastar:** inclina na direção do movimento e faz um "pouso" ao soltar. O arraste é nativo (`startDragging`), então é preciso verificar se o app ainda recebe o evento de soltar; se não, detectar pelo evento de janela movida.
- **Redimensionar pela roda:** pequeno estica.
- **Clique:** alternar entre três reações (pulo, inclinada, olhos fechados), sem repetir a anterior.
- **Acordar:** abre os olhos, pisca duas vezes e se estica.
- **Ocioso:** sortear um micro gesto a cada 20 a 60 s, em vez do ciclo fixo de 9 s. Intervalo irregular parece mais vivo.

### 4.2 O que precisa de arte nova (Etapa A6)

Especificação para o artista:

- Formato: **SVG**, um arquivo com grupos nomeados.
- Tela quadrada única, `viewBox="0 0 512 512"`. Cabeça centrada em x=256, base em y=490. Espaço livre de pelo menos 25% no topo para selos.
- Contorno externo claro de cerca de 16 unidades, para a raposa não sumir em papel de parede escuro.
- Legível a 56 px: nada de traço fino ou detalhe menor que 16 unidades.

| Grupo (`id`) | Variações | Ponto de rotação |
|---|---|---|
| `capuz` | 1 | base da cabeça |
| `orelha-esq`, `orelha-dir` | 1 cada, inteiras, desenhadas atrás do capuz | base da orelha |
| `marca` (`</>`) | 1 | centro |
| `rosto` | 1 (fundo branco) | centro |
| `sobrancelha-esq`, `sobrancelha-dir` | 1 cada (a animação move e gira) | centro |
| `olhos` | `abertos`, `meio`, `fechados`, `felizes`, `arregalados` | centro de cada olho |
| `pupila-esq`, `pupila-dir` | 1 cada, separadas do olho | centro |
| `boca` | `nenhuma`, `reta`, `sorriso`, `aberta`, `torta` | centro |
| `selo` | `interrogacao`, `pontos`, `exclamacao`, `zz`, `check`, `aviso`, `copiado` | centro do selo |

Com essas camadas: orelhas que mexem, olhar que segue o mouse, sobrancelha que levanta, bocejo, cara de dúvida e de susto. Para o olhar seguir o mouse fora da janela, usar `cursorPosition()` em intervalo baixo (por exemplo 100 ms, só acordada), medindo o custo antes de manter.

Se o dono preferir PNG em vez de SVG: quadros de 512×512 px, fundo transparente, mesma âncora; piscada com 3 quadros (aberto, meio, fechado), espreguiçar com 6, bocejo com 6, orelha com 4, a 12 quadros por segundo.

## 5. Balões de fala

### 5.1 Janela separada (recomendado)

Aumentar a janela do mascote não é boa opção:

- A janela inteira captura cliques. Um balão grande criaria uma área morta na área de trabalho. **[Código]**
- `ajustar_tamanho` calcula o tamanho da raposa pela **largura da janela**, força um quadrado e grava em disco. Um balão dentro dela quebraria essa conta. **[Código]**
- O clique através só nas partes transparentes não é oferecido pronto: `setIgnoreCursorEvents` vale para a janela toda, e há um pedido de repasse do movimento do mouse ([Tauri #6164](https://github.com/tauri-apps/tauri/issues/6164)) e não encontrei sinal de que tenha sido entregue.

Proposta: janela `balao`, criada oculta na inicialização:

- transparente, sem bordas, sempre no topo, fora da barra de tarefas;
- `focusable: false`, para nunca roubar o foco de onde o usuário digita;
- `parent` igual à janela do mascote. No Windows a filha fica acima da dona, é destruída com ela e é ocultada quando a dona é **minimizada** ([WebviewWindowBuilder](https://docs.rs/tauri/latest/tauri/webview/struct.WebviewWindowBuilder.html));
- sempre com `set_ignore_cursor_events(true)`, aplicado no Rust. Os cliques passam direto. Não precisa de polling do cursor.

Cuidados:

- O app usa `hide()`, não minimizar. `alternar_mascote` e o Alt+F4 precisam ocultar o balão explicitamente.
- Criar a janela no `setup` ou em comando `async`, por causa do risco de travamento no Windows ([mesma fonte](https://docs.rs/tauri/latest/tauri/webview/struct.WebviewWindowBuilder.html)).
- `capabilities/default.json` hoje cobre só `mascote`.
- `App.tsx` sempre desenha o mascote; é preciso escolher o conteúdo pelo nome da janela.
- O evento de fechar janela em `lib.rs` vale para todas as janelas; conferir que o balão se comporta bem.
- Fechar o balão ao arrastar, redimensionar ou mudar de canto, e ao clicar na raposa (o balão em si não recebe cliques). A frase sobre arrastar ou redimensionar só aparece depois que o gesto termina, uma vez por gesto.
- Posição: acima da raposa; se não couber, abaixo; alinhar para dentro da tela usando a `work_area`. Escrever como função pura em `posicao.rs`, com testes, incluindo monitor de origem negativa.
- O texto tem tamanho fixo (13 a 14 px lógicos), independente do tamanho da raposa. Largura máxima de 220 px, até duas linhas.
- Uma segunda webview usa mais memória, porque cada controle WebView2 acrescenta processos ([desempenho do WebView2](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/performance), [modelo de processos](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/process-model)). Medir, não presumir.

### 5.2 Comportamento e frequência

Todos os números abaixo são **proposta**.

- Duração: 3 s + 50 ms por caractere, no máximo 7 s.
- Um balão por vez; nunca empilhar.
- Fala por iniciativa própria: no máximo 1 a cada 20 minutos e 6 por dia.
- Reação a clique: no máximo 1 frase a cada 8 s; a animação acontece sempre.
- Não repetir as 3 últimas frases.
- A frase de acordar conta como fala espontânea, porque basta passar o mouse para acordar.
- A frase de primeira vez e o limite diário precisam de gravação em disco.
- Não falar quando: dormindo (salvo a frase antes de dormir, dita antes), arrastando, oculto, ou em tela cheia ou apresentação. O Windows informa esses casos por `SHQueryUserNotificationState` ([valores](https://learn.microsoft.com/en-us/windows/win32/api/shellapi/ne-shellapi-query_user_notification_state)).
- Bandeja: submenu **Falas** com `Normal`, `Poucas` (só reações ao usuário) e `Silenciada`. A escolha é gravada em disco, como o tamanho.
- A primeira fala ensina o controle: "Se eu falar demais, me silencie na bandeja."

### 5.3 Frases que já podem ser usadas

Nenhuma afirma processamento ou resultado.

| Situação | Frases |
|---|---|
| Primeira vez | "Oi! Sou a raposa do Eazyp." · "Se eu falar demais, me silencie na bandeja." |
| Início do app | "Cheguei. Arco nas costas." · "Capuz no lugar." · "Por aqui." |
| Bom dia / tarde / noite | "Bom dia. Vamos mirar bem hoje?" · "Boa tarde. Bom te ver." · "Boa noite. Ainda por aqui?" |
| Acordar | "Hm? Já acordei." · "Só estava de olhos fechados." · "Voltei." |
| Clique | "Opa!" · "Oi, oi." · "Cuidado com as orelhas." · "Belo dedo, hein." · "Ainda estou aprendendo meu ofício." |
| Muitos cliques seguidos | "Calma, sou uma só." · "Isso faz cócegas." |
| Depois de arrastar | "Boa vista daqui." · "Novo esconderijo." · "Aqui está bom." |
| Aumentar | "Agora me veem de longe." |
| Diminuir | "Modo discreto." |
| Ociosa | "Um bom pedido começa com um objetivo claro." · "Dica: diga para quem é o texto." · "Dica: diga o formato que você quer." · "Dica: um exemplo vale muito." · "Alongando a corda do arco." · "Pausa para água?" |
| Antes de dormir | "Vou cochilar. Passe o mouse para me chamar." |

### 5.4 Frases bloqueadas até existir evento real

Só podem ser ligadas quando a integração com a IA emitir o evento correspondente.

| Evento real | Frases |
|---|---|
| Tarefa recebida (`focado`) | "Alvo recebido." · "Deixe comigo." |
| Analisando (`pensando`) | "Lendo com atenção..." · "Vendo o que você quer dizer." |
| Gerando (`processando`) | "Afiando as palavras..." · "Ajustando a mira." |
| Resultado pronto (`concluido`) | "Pronto. Dê uma olhada." · "Flecha no alvo." |
| Copiado | "Copiado. É só colar." |
| Precisa de atenção (`alerta`) | "Preciso de você aqui." |
| Falha (`erro`) | "Essa flecha não saiu. Veja o motivo." |

O submenu "Testar estado" (só em desenvolvimento) pode mostrar estas frases para revisão, marcadas como teste.

## 6. Cores

A identidade é monocromática. A folha aprovada já mostra uma variante "Acento (Windows)" em azul, que serve de precedente. **[Código]**

Proposta contida (**toda ela é decisão do dono**):

- A raposa continua preta e branca.
- A cor aparece só no **selo** ou na marca `</>`, e de forma breve.
- Cor nunca é o único sinal: sempre acompanhada do ícone e do movimento.
- Selos coloridos com contorno escuro ou claro, para funcionar em qualquer papel de parede.

| Estado | Destaque sugerido |
|---|---|
| neutro, dormindo | sem cor |
| focado, pensando, processando | azul `#3B82F6` |
| concluido | verde `#22A06B` |
| alerta | âmbar `#D99100` |
| erro | vermelho `#D64545` |

Opções, da mais discreta para a mais chamativa: (a) sem cor; (b) uma cor só, o azul, para atividade; (c) a tabela inteira. Recomendo **(b) mais vermelho para erro**. Usar a cor de destaque do Windows é outra opção, que exige leitura no Rust e teste de contraste.

## 7. Acessibilidade e custo

### 7.1 Movimento reduzido

- No Windows 10, desligar "Mostrar animações no Windows", ou no Windows 11 "Efeitos de animação", ativa `prefers-reduced-motion: reduce` ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)).
- Animação automática com mais de 5 s ao lado de outro conteúdo deve poder ser pausada, parada ou ocultada ([WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)). Animação disparada por interação deve poder ser desligada ([WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), nível AAA).

Com movimento reduzido: sem respiração, pulo, inclinação, hover animado nem piscar. Os estados continuam distinguíveis por cabeça e selo parados. O balão aparece sem deslizar. Acrescentar também na bandeja: **Animações: Normais / Calmas / Desligadas**.

O texto do balão precisa de contraste mínimo de 4,5:1. A janela não recebe foco, então não dá para contar com leitor de tela sem teste específico. Nada essencial (como o motivo de um erro) pode existir só no balão.

### 7.2 CPU e memória

- Orçamento sugerido, a validar: raposa parada com CPU média abaixo de 1%; nenhum laço contínuo de `requestAnimationFrame`. **[Estimativa]**
- Trocar animação `infinite` por gestos curtos com pausas (temporizador irregular). Dormindo, quase imóvel.
- Oculta: pausar animações e temporizadores de forma explícita. O `requestAnimationFrame` é pausado em abas em segundo plano ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame)), mas **é preciso verificar** o que o `hide()` do Tauri faz com o CSS no WebView2.
- Pré-carregar as imagens, para não piscar na troca.

**Protocolo de medição:** build de release; anotar CPU e memória somando o processo do app e os processos WebView2 filhos, após 5 min em cada situação (parada, dormindo, oculta, com balão). Repetir antes e depois de cada etapa.

## 8. Etapas

Os caminhos abaixo partem de `apps/desktop/`. Testes automatizados: `npm test`, `npm run lint`, `npm run build` e `cargo test` em `src-tauri`.

Teste manual comum a toda etapa visual: tamanhos 56, 88 e 192; escala 100% e 150%; fundo claro e escuro; efeitos de animação do Windows ligados e desligados.

### Etapa A1: base e correções (pode começar já)

- **Fazer:** medição inicial; `onAnimationEnd` filtrando o nome da animação; duração e retorno por estado; movimento reduzido completo; submenu **Animações: Normais / Calmas / Desligadas**, gravado em disco; pausa quando oculta (se `hide()` não gerar `visibilitychange`, o Rust avisa a interface).
- **Arquivos:** `src/features/mascote/Mascote.tsx`, `useEstadoMascote.ts`, `usePiscar.ts`, `estados.ts`, `src/index.css`, `Mascote.test.tsx`, `src-tauri/src/bandeja.rs`, `src-tauri/src/lib.rs`.
- **Pronto quando:** a escolha de animação vale após reiniciar; nenhum estado fica preso; com movimento reduzido nada se mexe; números de CPU e memória anotados.
- **Teste:** temporizadores falsos para cada retorno; `matchMedia` simulado; o pulo não é cortado pela troca de imagem.

### Etapa A2: vida com a arte atual

- **Depende de:** decisões 5 (selos) e 6 (mapa de caras).

- **Fazer:** duas cabeças e selos em SVG; sono de olhos fechados; reações da seção 4.1; gestos ociosos irregulares.
- **Arquivos:** `estados.ts`, `Mascote.tsx`, novo `Selo.tsx`, novo `useGestos.ts`, `src/index.css`, `Mascote.test.tsx`.
- **Pronto quando:** os 8 estados são distinguíveis a 88 px, sem salto lateral na troca.
- **Teste:** o teste "oito estados, cada um com imagem própria" **precisa mudar** para "combinação única de cabeça, selo e movimento"; o teste de piscar usa `ESTADOS.concluido.imagem` e precisa ser revisto. Manual: percorrer "Testar estado".

### Etapa A3: janela do balão

- **Fazer:** janela `balao`, posição, ocultação junto com a raposa e cliques atravessando. Uma frase fixa, **só em desenvolvimento**.
- **Arquivos:** `src-tauri/src/lib.rs`, novo `balao.rs`, `posicao.rs`, `bandeja.rs`, `tamanho.rs` (fechar ao redimensionar), `capabilities/default.json`, `tauri.conf.json` (se a janela for declarada ali), `src/App.tsx`, nova pasta `src/features/balao/`, `src/index.css`.
- **Pronto quando:** o balão não rouba foco nem cliques, não sai da tela e some junto com a raposa.
- **Teste:** unitário de posição (quatro cantos, origem negativa, 150%). Manual: digitar num editor enquanto o balão aparece; clicar através dele; dois monitores; Alt+F4; bandeja.

### Etapa A4: falas para o usuário

- **Fazer:** frases da seção 5.3, limites de frequência, submenu **Falas** com gravação em disco e detecção de tela cheia. O balão só chega ao usuário quando o silenciar estiver pronto.
- **Arquivos:** `src/features/balao/`, `src/features/mascote/Mascote.tsx`, `src-tauri/src/balao.rs`, `bandeja.rs`, `Cargo.toml` (se a API do Windows exigir).
- **Pronto quando:** respeita silenciar, inclusive após reiniciar; não fala em tela cheia; respeita os limites.
- **Teste:** frequência e repetição com temporizadores falsos; manual em tela cheia e apresentação.

### Etapa A5: cor contida

- **Depende de:** decisão do dono.
- **Arquivos:** `Selo.tsx`, `src/index.css`.
- **Pronto quando:** paleta aprovada, visível em fundo claro e escuro, e compreensível em preto e branco.
- **Teste:** manual em vários fundos e com filtro de cores do Windows.

### Etapa A6: SVG em camadas

- **Depende de:** arte da seção 4.2 aprovada.
- **Arquivos:** novo `Raposa.tsx` (SVG), `Mascote.tsx`, `estados.ts`, `usePiscar.ts`, `src/index.css`, assets e testes.
- **Pronto quando:** nítida a 192 px com 150%; olhos, sobrancelhas, orelhas e boca mudam por estado; CPU dentro do orçamento.
- **Teste:** unitário por camada visível em cada estado; comparação visual; nova medição.

### Etapa A7: estados e frases reais

- **Depende de:** integração da IA.
- **Fazer:** emitir `mascote:estado` a partir das operações reais e ligar as frases da seção 5.4.
- **Pronto quando:** cada frase só aparece depois do evento verdadeiro.
- **Teste:** simular sucesso, falha, cancelamento e demora; falha nunca mostra frase de sucesso.

## 9. Ideias futuras ("e tudo mais")

Todas são **[Estimativa]** e opcionais:

- Pose de corpo inteiro ocasional (espreguiçar, olhar em volta), com arte nova.
- Cauda e aljava animadas, se um dia a janela mostrar o corpo.
- Acessório discreto por data especial, desligado por padrão.
- Sons curtos, desligados por padrão.
- Lembrete de pausa, só se o usuário ativar.

Como inspiração geral sobre mascotes de desktop (conhecimento geral, não pesquisado para este plano): o que agrada é reagir ao usuário e variar o comportamento; o que irrita é interromper, repetir e cobrir o trabalho. Nada de personagem, frase ou arte de terceiros deve ser copiado.

## 10. Decisões do dono

1. **Cor:** nenhuma, só azul (com vermelho no erro) ou paleta por estado.
2. **Tom:** as frases acima estão no tom certo ou devem ser mais secas? "Raposa" no feminino está certo? A raposa terá nome?
3. **Frequência padrão:** `Normal` ou `Poucas`.
4. **Arte nova:** vai existir SVG em camadas? Quem desenha e com qual direito de uso?
5. **Selos:** aceitar redesenhá-los em SVG, fora do PNG (muda o visual aprovado).
6. **Cara de dormir, alerta e erro:** aprovar o mapa da seção 4.1.
7. **Olhar seguindo o mouse** e **sons**: quer ou não.
8. **Rive:** só se quiser um editor de animação, aceitando o plano pago.
