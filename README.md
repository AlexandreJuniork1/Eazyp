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

## 🚀 Instale em 3 passos

1. Clique em **Baixar o Eazyp** e abra o `Eazyp-Instalador.exe`.
   Se aparecer um aviso azul do Windows, clique em **Mais informações** e **Executar assim mesmo**
   (o programa ainda não tem assinatura digital).
2. O painel abre sozinho. Clique em **Abrir página da chave** e crie a sua chave gratuita do Gemini.
3. Cole a chave, clique em **Salvar chave** e pronto.

Não precisa instalar mais nada. Problemas? Veja o [guia de instalação](docs/instalacao.md).

## 🦊 Como usar

1. Clique na raposa. Abre só um campo, transparente, por cima da sua tela.
2. Escreva o que você quer e aperte **Enter** (ou a seta). `Shift+Enter` pula linha.
3. Clique em **Copiar** e cole no Gemini, no ChatGPT, no Claude ou onde preferir.

Se quiser, marque **Mais objetivo**, **Mais detalhado** ou **Mais técnico** (aparecem quando você
começa a escrever). Para mudar o resultado, use **Quer mudar algo?**. A chave e o provedor ficam na
engrenagem.

| Para | Faça |
|---|---|
| Mover a raposa | Arraste com o mouse |
| Abrir o campo pelo teclado | `Ctrl+Shift+Espaço` |
| Desistir de uma geração | Clique no **X** (o provedor ainda pode contar o uso) |
| Lugar da raposa | Ela volta onde você deixou |
| Mudar o tamanho | Gire a roda do mouse em cima dela |
| Mais ajustes (curto, formal, tópicos) | Botão **Mais ajustes** |
| Desligar as falas da raposa | Ícone perto do relógio > **Falas da raposa** |
| Fechar o painel | Clique na raposa ou aperte `Esc` |
| Esconder ou sair | Ícone perto do relógio |

Ela pisca, faz gestos, mostra um selo enquanto trabalha e dorme quando fica parada.

## 🔒 Seus dados

- Seus textos vão para o provedor escolhido quando você pede a melhoria. Não há servidor do Eazyp nem histórico.
- **No plano gratuito do Gemini, o Google pode usar e ler o que você enviar.** Não mande dados pessoais
  ou sigilosos. Os termos da API exigem 18 anos ou mais.
- A chave fica no Gerenciador de Credenciais do Windows.

O plano gratuito tem limites e às vezes o Google responde que está sobrecarregado. O Eazyp tenta de
novo sozinho; se ainda falhar, espere um pouco.

Também aceita chaves da OpenAI e da Anthropic (pagas), em **Outros provedores**.

## 🗺️ O que vem por aí

- Histórico dos seus pedidos.
- Atalho no teclado e iniciar junto com o Windows.
- Opção para desligar as animações pelo menu.

## 🛠️ Para desenvolvedores

Tauri 2 (Rust), React 19, TypeScript e Tailwind 4, com testes em Vitest e `cargo test`.

[Como rodar e compilar](docs/desenvolvimento.md) ·
[Arquitetura](docs/arquitetura.md) ·
[Decisões técnicas](docs/decisoes-tecnicas.md) ·
[Como contribuir](CONTRIBUTING.md) ·
[Histórico de versões](CHANGELOG.md)

## Licença

Ainda não definida. Todos os direitos reservados ao autor.
