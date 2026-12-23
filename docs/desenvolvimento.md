# Para desenvolvedores

Quem só quer usar o Eazyp não precisa de nada daqui: veja [instalacao.md](instalacao.md).

## Preparar o ambiente

### Pré-requisitos

- Node.js 24
- Rust 1.94.1 ou mais novo (via rustup)
- Visual Studio Build Tools 2022 com "Desenvolvimento para desktop com C++"
- WebView2 (já vem no Windows 11)

### Passos

```powershell
npm --prefix apps/desktop ci
```

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Desktop | Tauri 2, Rust |
| Interface | React, TypeScript, Vite, Tailwind CSS |
| Testes e automação | Vitest, React Testing Library, cargo test, ESLint, GitHub Actions |

## Arquitetura

Diagrama e responsabilidades em [docs/arquitetura.md](arquitetura.md).

## Estrutura do projeto

| Pasta | Responsabilidade |
|---|---|
| `apps/desktop` | Interface React e aplicativo Tauri |
| `assets` | Imagens usadas pelo projeto |
| `docs` | Documentação técnica |

## Execução em desenvolvimento

```powershell
npm --prefix apps/desktop run tauri dev
```

Com o aplicativo aberto, clique no ícone da bandeja para ocultar ou mostrar a raposa; o botão
direito abre o menu. `Alt+F4` apenas oculta: para encerrar, use **Sair**. Gire a roda do mouse sobre a raposa para
aumentar ou diminuir. Clique na raposa ou aperte `Ctrl+Shift+Espaço` para abrir o painel; `Esc` o esconde.

## Testes

```powershell
npm --prefix apps/desktop test
```

```powershell
cargo test --manifest-path apps/desktop/src-tauri/Cargo.toml
```

## Build e instalação

```powershell
npm --prefix apps/desktop run tauri build
```

O instalador NSIS sai em `apps/desktop/src-tauri/target/release/bundle/nsis`.
