# Decisões

## Aprovado pelo Junior (27/12/2026)
- Direção visual A, mangá em preto e branco com uma cor forte.
- GitHub Pages, no endereço `alexandrejuniork1.github.io/Eazyp`.
- Só português.
- Pasta `site/` neste repositório.
- Regras de `specs/design.md`, textos de `specs/textos.md` e as fontes Dela Gothic One e Onest dentro do site.
- Imagens de `imagens.md`.
- A página montada em `publico/`.

## Falta para ir ao ar
- Ligar o GitHub Pages com a origem "GitHub Actions". A automação é `.github/workflows/site.yml`.
- Depois: conferir o endereço público, a prévia do link, o Lighthouse e um celular real.

## Mudou na montagem, depois do ok
- Rostos com até 108 px (era 72). Rostos pensando e processando saíram: não tinham lugar na página.
- Captura do e-mail recortada no resultado.
- No celular, a flecha só anima quando aparece na tela.

## Anotações
- A captura da barbearia corta o prompt no meio. Usar o texto inteiro só se o Junior enviar; não completar por conta própria.
- Hallmark: `sloplint` sem FAIL. O modo `--render` não roda (falta `puppeteer-core`); a página foi vista no Chrome por script.
- Lighthouse e celular real: ainda não testados.
