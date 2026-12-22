# Eazyp

App Windows (Tauri 2 + React 19 + Rust): uma raposa na tela abre um campo que transforma um
pedido curto em um prompt completo. Textos, código e commits em português.

## Mapa (apps/desktop)

| Arquivo | O que faz |
|---|---|
| `src-tauri/src/lib.rs` | Inicialização, comandos, eventos das janelas |
| `src-tauri/src/painel.rs` | Janela do campo: abrir, seguir a raposa, altura |
| `src-tauri/src/atalho.rs` | `Ctrl+Shift+Espaço` |
| `src-tauri/src/lugar.rs` | Grava e restaura o lugar da raposa |
| `src-tauri/src/posicao.rs` | Contas de posição na tela |
| `src-tauri/src/tamanho.rs` | Tamanho da raposa |
| `src-tauri/src/bandeja.rs` | Ícone e menu da bandeja |
| `src-tauri/src/ia.rs`, `src-tauri/src/ia/` | Chaves, chamadas à IA, cancelamento e instrução do prompt |
| `src/features/painel/` | Campo, resultado e configuração |
| `src/features/mascote/` | Raposa e suas expressões |

## Testes (em apps/desktop)

```
npm run lint && npm test && npm run build
cd src-tauri && cargo test && cargo clippy --all-targets
```

## Cuidados

- Chaves de API ficam só no Gerenciador de Credenciais do Windows, nunca no frontend ou em arquivo.
- Publicar: a tag `vX.Y.Z` gera o instalador; a versão precisa bater com `tauri.conf.json`.
