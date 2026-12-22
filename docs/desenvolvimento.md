# Para desenvolvedores

Quem só quer usar o Eazyp não precisa de nada daqui: veja [instalacao.md](instalacao.md).

## Preparar o ambiente

### Pré-requisitos

- Node.js 24
- Python 3.12
- Rust (via rustup)
- Visual Studio Build Tools 2022 com "Desenvolvimento para desktop com C++"
- WebView2 (já vem no Windows 11)
- Docker Desktop com WSL2

### Passos

Copie o arquivo de ambiente e troque a senha:

```powershell
Copy-Item .env.example .env
```

Instale as dependências:

```powershell
npm --prefix apps/desktop ci
```

```powershell
npm --prefix apps/api ci
```

```powershell
python -m venv services/motor-ia/.venv
```

```powershell
services\motor-ia\.venv\Scripts\python.exe -m pip install -r services/motor-ia/requirements-dev.txt
```

Suba os serviços:

```powershell
docker compose up -d --build
```

Para encerrar:

```powershell
docker compose down
```

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Desktop | Tauri 2, Rust |
| Interface | React, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, NestJS, Swagger |
| IA | Python, FastAPI, Pydantic |
| Banco de dados | PostgreSQL (ainda sem uso pela API) |
| Infraestrutura | Docker Compose, GitHub Actions |
| Testes | Vitest, React Testing Library, Pytest, ESLint, Ruff |

## Arquitetura

Diagrama e responsabilidades em [docs/arquitetura.md](arquitetura.md).

## Estrutura do projeto

| Pasta | Responsabilidade |
|---|---|
| `apps/desktop` | Interface React e aplicativo Tauri |
| `apps/api` | API NestJS com as regras de negócio |
| `services/motor-ia` | Serviço Python de inteligência artificial |
| `assets` | Imagens usadas pelo projeto |
| `docs` | Documentação técnica |

## Execução em desenvolvimento

Execute os comandos na raiz do projeto. Na primeira vez, instale as dependências conforme
a seção "Preparar o ambiente" acima e crie o arquivo `.env`:

```powershell
Copy-Item .env.example .env
```

```powershell
docker compose up -d --build
```

```powershell
npm --prefix apps/desktop run tauri dev
```

Com o aplicativo aberto, clique no ícone da bandeja para ocultar ou mostrar a raposa; o botão
direito abre o menu. `Alt+F4` apenas oculta: para encerrar, use **Sair**. Gire a roda do mouse sobre a raposa para
aumentar ou diminuir. Clique na raposa para abrir o painel; `Esc` ou o `X` o escondem.

## Testes

```powershell
npm --prefix apps/desktop test
```

```powershell
npm --prefix apps/api test; npm --prefix apps/api run test:e2e
```

```powershell
cd services/motor-ia; .\.venv\Scripts\python.exe -m pytest
```

## Build e instalação

```powershell
npm --prefix apps/desktop run tauri build
```

O instalador NSIS sai em `apps/desktop/src-tauri/target/release/bundle/nsis`.
