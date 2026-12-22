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

O Eazyp faz essa parte: você conta o que quer em poucas palavras e ele monta o pedido.

## ✨ Antes e depois

Três testes reais no aplicativo, com o Gemini gratuito (modelo Flash-Lite), sem editar as respostas.

| Seu objetivo | Você escreve | O Eazyp devolve |
|---|---|---|
| Vender mais cortes na minha barbearia | faz um post pro instagram | Crie um post para o Instagram focado em atrair clientes e vender mais cortes de cabelo em uma barbearia. O texto deve ser persuasivo, destacar os benefícios de um bom visual e incluir uma chamada para ação (CTA) clara para agendamento. [preencher: qual é o diferencial da barbearia ou promoção atual?] |
| Passar na prova de matemática de sexta | me explica fração | Explique o conceito de frações de forma simples e clara, com exemplos práticos do dia a dia, para ajudar um aluno do ensino fundamental a estudar para uma prova de matemática. [preencher: Quais são os tópicos específicos de frações que cairão na prova, como simplificação, soma ou multiplicação?] |
| Conseguir meu primeiro emprego numa loja | faz um curriculo pra mim | Crie um currículo profissional voltado para o primeiro emprego em uma loja (vaga de Atendente ou Operador de Caixa). O currículo deve ser simples, direto e destacar habilidades transferíveis, educação e disposição para aprender. [preencher: Nome completo, telefone, e-mail, escolaridade atual e eventuais cursos ou trabalhos voluntários]. |

Onde falta informação, ele costuma deixar **[preencher: ...]** e perguntar. Ainda assim, revise: ele
supôs que o aluno é do ensino fundamental e que a vaga é de atendente ou operador de caixa.

<p align="center">
  <img src="docs/imagens/1-voce-escreve.png" alt="Painel preenchido" width="260">
  &nbsp;
  <img src="docs/imagens/2-resultado.png" alt="Pedido melhorado" width="260">
  &nbsp;
  <img src="docs/imagens/3-curriculo.png" alt="Exemplo do currículo" width="260">
</p>

## 🚀 Instale em 3 passos

1. Clique em **Baixar o Eazyp** e abra o `Eazyp-Instalador.exe`.
   Se aparecer um aviso azul do Windows, clique em **Mais informações** e **Executar assim mesmo**
   (o programa ainda não tem assinatura digital).
2. O painel abre sozinho. Clique em **Abrir página da chave** e crie a sua chave gratuita do Gemini.
3. Cole a chave, clique em **Salvar chave** e pronto.

Não precisa instalar mais nada. Problemas? Veja o [guia de instalação](docs/instalacao.md).

## 🦊 Como usar

Clique na raposa e preencha dois campos:

| Campo | O que colocar | Exemplo |
|---|---|---|
| **Seu objetivo** | O resultado que você quer na vida real. É o **porquê**. | Vender mais cortes na barbearia |
| **Seu pedido para a IA** | O que você pediria à IA, do jeito que sair. É o **quê**. | faz um post pro instagram |

Na dúvida, clique em **Ver exemplo**. Depois:

1. Se quiser, marque **Mais objetivo**, **Mais detalhado** ou **Mais técnico**.
2. Clique em **Melhorar meu pedido**.
3. Clique em **Copiar** e cole no Gemini, no ChatGPT, no Claude ou onde preferir.

Quer mudar algo? Escreva em **Quer mudar algo?** e clique em **Ajustar**.

| Para | Faça |
|---|---|
| Mover a raposa | Arraste com o mouse |
| Mudar o tamanho | Gire a roda do mouse em cima dela |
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
