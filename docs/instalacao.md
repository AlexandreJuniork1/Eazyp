# Instalação no Windows

## Pré-requisitos

- Node.js 24
- Python 3.12
- Rust (via rustup)
- Visual Studio Build Tools 2022 com "Desenvolvimento para desktop com C++"
- WebView2 (já vem no Windows 11)
- Docker Desktop com WSL2

## Passos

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
