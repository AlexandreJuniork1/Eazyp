# Design: mangá em preto e branco

Ideia: o pedido curto é uma flecha. A raposa atira e ela chega ao quadro seguinte como pedido completo.

## Cores

| Nome | Hex | Uso |
|---|---|---|
| Papel | `#F6F7F9` | fundo |
| Tinta | `#15161A` | texto, contornos, quadros escuros |
| Cinza de retícula | `#E3E5EA` | fundo de quadro, pontos de retícula |
| Tinta média | `#4A4D57` | texto secundário |
| Laranja | `#FF6B1A` | só o botão de baixar e a flecha |

O laranja vem da versão colorida da raposa. Texto sobre laranja: sempre Tinta (contraste 6,3).

## Fontes

- Títulos: **Dela Gothic One**, letra pesada de capa de mangá. Reserva: Arial Black.
- Texto: **Onest**, 400 e 700. Mínimo de 16 px no corpo. Reserva: Segoe UI.
- Títulos em caixa normal, nunca tudo em maiúsculas.

## Forma

- Quadros de quadrinho com contorno de 3 px, cantos retos e tamanhos diferentes.
- Espaço estreito entre quadros da mesma cena (12 a 16 px) e largo entre seções (120 px ou mais no computador, 72 no celular).
- Escala: 4, 8, 12, 16, 24, 32, 48, 72, 120, 160 px. Largura máxima: 1360 px.
- Celular: os quadros viram uma coluna, na ordem de leitura.

## Imagens

- Raposa de corpo inteiro no topo, com até 340 px de largura (o original tem 338 x 481).
- Rostos com expressão: até 108 px (originais de 145 px, tratados para 216).
- Painel do app: a interface real, capturada em resolução dobrada, com texto de teste real.

## Movimento

Uma animação marcante, no topo: a flecha sai do balão com a frase e o quadro do pedido completo aparece.
O resto fica parado, só com resposta ao passar o mouse e ao foco. Com "reduzir movimento", mostrar o estado final.

## Tom

Direto, frases curtas, "você". A raposa fala pouco, só com frases que já existem no app.

## Evitar

- Degradê, brilho, vidro, sombra desfocada.
- Três cartões iguais em fila, etiqueta em cápsula sobre título, emoji como ícone.
- Laranja em fundo, título ou enfeite.
- "Respostas melhores garantidas", "código aberto" (não há licença aberta), número da versão ou tamanho do arquivo (envelhecem).
