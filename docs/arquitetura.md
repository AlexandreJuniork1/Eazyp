# Arquitetura

## O que o aplicativo instalado usa

```mermaid
flowchart LR
  subgraph App["Eazyp no Windows (Tauri 2)"]
    UI[Telas em React] -->|comandos| Rust[Camada Rust]
  end
  Rust -->|guarda e lê a chave| Cofre[(Gerenciador de Credenciais)]
  Rust -->|HTTPS| G[Google Gemini]
  Rust -->|HTTPS| O[OpenAI]
  Rust -->|HTTPS| A[Anthropic]
  Rust -->|versão nova| GH[GitHub Releases]
```

Não há servidor próprio nem banco de dados. Cada pessoa usa a própria chave.

| Parte | Responsabilidade |
|---|---|
| React | Painel, mascote e expressões |
| Rust | Janelas, bandeja, posição, chave e chamadas à IA |

## Mascote

A janela `mascote` é transparente, sem bordas e sempre visível. O Rust cuida da bandeja e da posição
(`bandeja.rs`, `posicao.rs`, `tamanho.rs`). O React desenha a cabeça, o selo e o movimento de cada
estado, recebido pelo evento `mascote:estado`. No uso normal aparecem `neutro`, `processando`,
`concluido`, `alerta`, `erro` e `dormindo`; os demais podem ser testados no menu de desenvolvimento.

## Painel

A janela `painel` começa oculta e abre ao lado do mascote (`painel.rs`). No primeiro uso, sem chave
cadastrada, ela abre sozinha.

## Balão e flecha

A janela `balao` mostra as falas e, durante a Flechada, o menu de escolhas e o voo da flecha.
Nunca recebe foco, para a seleção continuar no programa da pessoa. Só recebe clique com o menu aberto.

## Flechada

`flechada.rs` copia a seleção, pergunta o que fazer (`escolha.rs`), pede o resultado ao painel escondido e cola o resultado. Antes de colar,
confere se a mesma seleção continua no lugar. `flechada/transferencia.rs` guarda e devolve o que a
pessoa tinha copiado.

## Olho da raposa

`recorte.rs` cria a janela `recorte` só na hora, para marcar um pedaço da tela. A captura acontece
depois que ela some. A imagem fica na memória e só sai do computador quando a pessoa envia o pedido.

## Perfil e evolução

O texto de "Sobre você" e a contagem de prompts ficam no armazenamento local do painel
(`SobreVoce.tsx` e `features/evolucao`). O perfil acompanha cada pedido; a contagem não sai do computador.

## Atualização

`atualizacao.rs` consulta a última versão no GitHub, baixa o instalador e só o executa se o SHA-256
bater com o informado lá. Limite: isso protege contra download alterado, mas não contra a conta do
GitHub invadida. Para isso, seria preciso assinar o instalador com uma chave própria.

## Chamada ao Gemini

O Rust usa a Interactions API com `store: false` e resposta em JSON. Em erro de sobrecarga (5xx) ou
de limite (429) ele tenta de novo, até três vezes, com pausas e o modelo leve. Cada tentativa espera no máximo 45 segundos.
