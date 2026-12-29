<p align="center">
  <img src="assets/mascote/raposa_arqueira_mono_corpo_inteiro.png" alt="Raposa arqueira, mascote do Eazyp" width="190">
</p>

<h1 align="center">Eazyp</h1>

<p align="center"><b>Você escreve do seu jeito. A raposa transforma num pedido que a IA entende.</b></p>

<p align="center">
  <img alt="Windows 10 e 11" src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4">
  <img alt="Funciona de graça com o Gemini" src="https://img.shields.io/badge/Gemini-plano%20gratuito-3B82F6">
  <img alt="Feito com Tauri e React" src="https://img.shields.io/badge/Tauri%202-React%20%7C%20Rust-222222">
</p>

<p align="center">
  <a href="https://github.com/AlexandreJuniork1/Eazyp/releases/latest/download/Eazyp-Instalador.exe"><b>⬇ Baixar o Eazyp para Windows</b></a>
</p>

---

## 🎬 Trailer

<p align="center">
  <a href="https://github.com/AlexandreJuniork1/Eazyp/raw/main/docs/video/eazyp-trailer.mp4"><img src="docs/imagens/trailer-capa.png" alt="Assistir ao trailer do Eazyp, com narração" width="640"></a>
</p>
<p align="center">O Eazyp em 27 segundos, com narração. Clique na imagem para baixar o vídeo (4 MB).</p>

## 📺 Tutorial em 90 segundos

<p align="center">
  <a href="https://github.com/AlexandreJuniork1/Eazyp/raw/main/docs/video/eazyp-tutorial.mp4"><img src="docs/imagens/video-capa.png" alt="Assistir ao tutorial em vídeo, com narração" width="640"></a>
</p>
<p align="center">Instalação, chave gratuita e primeiro pedido, com narração. Clique na imagem para baixar o vídeo (2 MB).</p>

## 😕 O problema

Muita gente pede à IA "faz um post" e recebe um texto genérico. Faltou dizer para quem, para quê e
como. Os guias de quem faz as IAs recomendam pedidos claros e específicos
([pesquisa com as fontes](docs/pesquisa-prompts.md)), mas pouca gente sabe montar um.

O Eazyp faz essa parte: você escreve uma frase e ele monta o pedido completo, com contexto.

## ✨ Antes e depois

Testes reais no aplicativo, com o Gemini gratuito (modelo Flash-Lite), sem editar as respostas.

<p align="center">
  <img src="docs/imagens/1-voce-escreve.png" alt="Só o campo, com o pedido quero um app para barbearia" width="270">
</p>
<p align="center">
  <img src="docs/imagens/2-resultado.png" alt="Prompt completo para o app de barbearia" width="270">
  &nbsp;
  <img src="docs/imagens/3-email.png" alt="Pedido simples de e-mail continua curto" width="270">
</p>

- **Projeto ou trabalho complexo** (um app, um site, um currículo): o prompt diz o que você quer,
  chama um especialista, lista pontos a considerar e o que entregar.
- **Pedido genérico** ("quero um app para barbearia"): o prompt manda **a sua IA fazer as perguntas**
  que faltam, uma por vez.
- **Pedido completo** (um e-mail com dia, hora e motivo): vai direto, curto.

Revise antes de usar: o texto é gerado por IA.

## 🚀 Tutorial: do zero ao primeiro prompt

Você precisa de Windows 10 ou 11, internet e uma conta Google. Não precisa instalar mais nada.

### 1. Instalar

1. Clique em **Baixar o Eazyp para Windows**, no topo desta página.
2. Abra o `Eazyp-Instalador.exe`.
3. Se aparecer um aviso azul do Windows, clique em **Mais informações** e **Executar assim mesmo**
   (o programa ainda não tem assinatura digital).
4. Siga o instalador. A raposa aparece na tela e o painel abre sozinho.

### 2. Criar a chave gratuita (uma vez só)

1. No painel, clique em **Abrir página da chave**.
2. Entre com a sua conta Google, clique em **Create API key** e copie o código.
3. Cole no campo e clique em **Salvar chave**.

A chave é como uma senha: não envie para ninguém.

### 3. Fazer o primeiro pedido

1. Clique na raposa ou aperte `Ctrl+Shift+Espaço`.
2. Escreva do seu jeito, por exemplo `quero um app para barbearia`, e aperte **Enter**.
3. Clique em **Copiar**.
4. Abra o Gemini, o ChatGPT ou o Claude e aperte `Ctrl+V`.

Problemas? Veja o [guia de instalação](docs/instalacao.md).

## 🦊 Como usar

1. Clique na raposa. Abre só um campo, transparente, por cima da sua tela.
2. Escreva o que você quer e aperte **Enter** (ou a seta). `Shift+Enter` pula linha.
3. Clique em **Copiar** e cole no Gemini, no ChatGPT, no Claude ou onde preferir.

Se quiser, marque **Mais objetivo**, **Mais detalhado** ou **Mais técnico** (aparecem quando você
começa a escrever). Para mudar o resultado, use **Quer mudar algo?**. A chave e a IA ficam na
engrenagem, aba **IA**. O botão de **teclado** mostra todos os atalhos.

### 🏹 Flechada

Sem abrir o campo: escreva onde você já está, selecione o texto e aperte `Alt+Q`. Um menu
pequeno aparece perto da raposa. Aperte o número ou clique:

| Tecla | O que ela faz com o texto |
|---|---|
| `1` | **Criar prompt** |
| `2` | **Corrigir** o português, sem mudar o seu jeito |
| `3` | **Resumir** |
| `4` | **Traduzir**: do português para o inglês, e de outros idiomas para o português |

O texto novo entra no mesmo lugar. Ela nunca envia por você: confira e aperte **Enter**.

- Mudou de ideia? `Esc` fecha o menu, e `Alt+Q` de novo desiste durante a espera.
- Saiu do texto? Ela não cola. Clique na raposa para copiar o resultado.
- Não funciona em programas abertos como administrador.
- No Excel, selecione o texto **dentro** da célula. No Planilhas Google, não use: cada linha do prompt
  pode cair numa célula.
- Selecione sempre um texto antes: alguns editores de código copiam a linha inteira sem seleção.
- Se o texto parecer ter CPF, cartão ou telefone, ela pergunta antes. Se enviar, o prompt aparece no
  painel, para copiar.
- Não use em terminais, nem no terminal de dentro do VS Code: lá, copiar pode parar o que está rodando.

### 👁️ Olho da raposa

Mostre em vez de explicar: um erro, uma planilha, um gráfico.

1. No campo, clique no **olho**. A tela escurece.
2. Arraste o mouse em volta do que você quer mostrar. `Esc` cancela.
3. Confira a miniatura, escreva o que você quer (ou deixe vazio) e aperte **Enter**.

O prompt já descreve o que aparece na imagem, então você cola só o texto. A imagem só é enviada
quando você manda gerar, refazer ou ajustar. Para descartar, clique no **X** dela. Dá para marcar no monitor em que a raposa está.

### 🙋 Raposa que te conhece

Na engrenagem, abra a aba **Sobre você** e conte quem você é e como gosta das respostas, por exemplo
`Sou professora de história. Gosto de respostas curtas`. A raposa usa isso quando ajudar no pedido.

### 👑 Raposa que evolui

Quanto mais você usa, mais ela ganha: cachecol (5 prompts), flecha de fogo (10), óculos (15),
dança (20), chapéu (30), flecha de estrela (40), corações (50) e coroa (60). A dança e os corações
aparecem quando você copia um prompt. Para trocar, abra a engrenagem, aba
**Roupinhas**, e clique no item. Clicar de novo tira.

### 🔄 Atualização automática

Quando sai uma versão nova, a raposa avisa. Clique nela e em **Atualizar agora**: o Eazyp baixa,
confere, instala e abre de novo.
Como o Eazyp fecha para isso, copie antes o prompt que estiver aberto. Funciona a partir da versão 0.5.0; quem tem uma anterior precisa
baixar esta uma vez, no topo da página.

| Para | Faça |
|---|---|
| Mover a raposa | Arraste com o mouse |
| Abrir o campo pelo teclado | `Ctrl+Shift+Espaço` |
| Trocar ou desligar a tecla da Flechada | Botão de teclado > **Trocar tecla** |
| Desistir de uma geração | Clique no **X** (o provedor ainda pode contar o uso) |
| Lugar da raposa | Ela volta onde você deixou |
| Procurar versão nova | Ícone perto do relógio > **Procurar atualizações** |
| Mudar o tamanho | Gire a roda do mouse em cima dela |
| Mais ajustes (curto, formal, tópicos) | Botão **Mais ajustes** |
| Desligar as falas da raposa | Ícone perto do relógio > **Falas da raposa** |
| Fechar o painel | Clique na raposa ou aperte `Esc` |
| Esconder ou sair | Ícone perto do relógio |

Ela pisca, faz gestos, mostra um selo enquanto trabalha e dorme quando fica parada.

## 🔒 Seus dados

- Seus textos vão para o provedor escolhido quando você pede a melhoria. Na Flechada, vai o texto selecionado, com os estilos marcados no painel. Não há servidor do Eazyp nem histórico.
- **No plano gratuito do Gemini, o Google pode usar e ler o que você enviar.** Não mande dados pessoais
  ou sigilosos. Os termos da API exigem 18 anos ou mais.
- **Olho da raposa:** o pedaço da tela que você marcou vai para o provedor junto com o pedido. Confira se
  não aparece senha ou dado pessoal. O Eazyp não grava a imagem no computador.
- **Sobre você:** o texto fica salvo no seu computador e vai para o provedor em cada pedido, inclusive na
  Flechada. Para parar, clique em **Apagar**.
- Para saber se há versão nova, o Eazyp consulta o GitHub ao abrir e uma vez por dia. Nada seu é enviado.
- A chave fica no Gerenciador de Credenciais do Windows.

O plano gratuito tem limites e às vezes o Google responde que está sobrecarregado. O Eazyp tenta de
novo sozinho; se ainda falhar, espere um pouco.

Também aceita chaves da OpenAI e da Anthropic (pagas), em **Outros provedores**.

## 🗺️ O que vem por aí

- Histórico dos seus pedidos.
- Iniciar junto com o Windows.
- Opção para desligar as animações pelo menu.

## 🛠️ Para desenvolvedores

Tauri 2 (Rust), React 19, TypeScript e Tailwind 4, com testes em Vitest e `cargo test`.

[Como o projeto foi construído](DOC.md) ·
[Como rodar e compilar](docs/desenvolvimento.md) ·
[Arquitetura](docs/arquitetura.md) ·
[Decisões técnicas](docs/decisoes-tecnicas.md) ·
[Como contribuir](CONTRIBUTING.md) ·
[Histórico de versões](CHANGELOG.md)

## Licença

Ainda não definida. Todos os direitos reservados ao autor.
