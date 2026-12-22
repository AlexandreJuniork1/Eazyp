<p align="center">
  <img src="assets/mascote/raposa_arqueira_mono_corpo_inteiro.png" alt="Raposa arqueira, mascote do Eazyp" width="180">
</p>

<h1 align="center">Eazyp</h1>

<p align="center">Assistente de otimização de prompts para Windows 10 e 11.</p>

<p align="center">
  <img alt="Tauri 2" src="https://img.shields.io/badge/Tauri-2-111111">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-111111">
  <img alt="NestJS 12" src="https://img.shields.io/badge/NestJS-12-111111">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-Python%203.12-111111">
</p>

> **Estado atual:** painel de prompts (Fase 3). O aplicativo ainda não otimiza prompts: a IA chega na Fase 4.

## Apresentação

Prompts curtos e vagos geram respostas genéricas. O Eazyp vai receber o seu objetivo e o seu prompt
e devolver instruções mais claras e completas, preservando a intenção original.

## Identidade visual

Uma raposa arqueira minimalista e monocromática, com detalhes discretos de tecnologia. Ela
flutua sobre a área de trabalho e tem uma expressão para cada estado da operação.

## Demonstração

Expressões do mascote (arte usada pelo aplicativo, não são capturas de tela):

| Neutro | Focado | Pensando | Processando | Concluído | Alerta | Erro | Dormindo |
|---|---|---|---|---|---|---|---|
| <img src="apps/desktop/src/assets/mascote/neutra.png" alt="Neutro" width="80"> | <img src="apps/desktop/src/assets/mascote/focada.png" alt="Focado" width="80"> | <img src="apps/desktop/src/assets/mascote/pensando.png" alt="Pensando" width="80"> | <img src="apps/desktop/src/assets/mascote/processando.png" alt="Processando" width="80"> | <img src="apps/desktop/src/assets/mascote/concluida.png" alt="Concluído" width="80"> | <img src="apps/desktop/src/assets/mascote/alerta.png" alt="Alerta" width="80"> | <img src="apps/desktop/src/assets/mascote/erro.png" alt="Erro" width="80"> | <img src="apps/desktop/src/assets/mascote/dormindo.png" alt="Dormindo" width="80"> |

As capturas de tela ainda serão adicionadas.

## Funcionalidades

**Concluídas**

- Estrutura do aplicativo desktop, da API e do motor de IA.
- Verificação de disponibilidade (`/saude`) na API e no motor.
- Mascote flutuante, transparente, sempre visível e arrastável.
- Ícone na bandeja para mostrar, ocultar, mover para os cantos e sair.
- Mascote dorme após 5 minutos parado e acorda com o mouse.
- Tamanho ajustável pela roda do mouse ou pela bandeja, lembrado entre execuções.
- Painel aberto pelo clique na raposa, com objetivo, prompt original e opções de personalização.
- Animações: respiração, piscada, espiada de lado, pulo no clique e reação ao mouse.

**Planejadas**

- Atalhos globais, lembrar a posição e iniciar com o Windows.
- Ligar as demais expressões às operações de IA.
- Resultado melhorado, ajustar, melhorar novamente, substituir o original e salvar no histórico.
- Integração com OpenAI e Anthropic.
- Histórico e configurações.
- Instalador para Windows.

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

Diagrama e responsabilidades em [docs/arquitetura.md](docs/arquitetura.md).

## Estrutura do projeto

| Pasta | Responsabilidade |
|---|---|
| `apps/desktop` | Interface React e aplicativo Tauri |
| `apps/api` | API NestJS com as regras de negócio |
| `services/motor-ia` | Serviço Python de inteligência artificial |
| `assets` | Imagens usadas pelo projeto |
| `docs` | Documentação técnica |

## Pré-requisitos, instalação e configuração

Passo a passo em [docs/instalacao.md](docs/instalacao.md).

## Execução em desenvolvimento

Execute os comandos na raiz do projeto. Na primeira vez, instale as dependências conforme
[docs/instalacao.md](docs/instalacao.md) e crie o arquivo `.env`:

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

Documentação da API: <http://127.0.0.1:3000/docs>.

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

## Roadmap

| Fase | Entrega | Situação |
|---|---|---|
| 1 | Fundação | Concluída |
| 2 | Mascote flutuante | Concluída |
| 3 | Painel de prompts | Concluída |
| 4 | Inteligência artificial | Planejada |
| 5 | Persistência e histórico | Planejada |
| 6 | Recursos avançados | Planejada |
| 7 | Instalador e versão 1.0 | Planejada |

## Histórico de versões

Ver [CHANGELOG.md](CHANGELOG.md).

## Contribuição

Ver [CONTRIBUTING.md](CONTRIBUTING.md).

## Segurança

- As chaves de IA serão guardadas no Gerenciador de Credenciais do Windows.
- Os serviços locais aceitam conexões somente do próprio computador.
- Arquivos `.env` não vão para o repositório.

## Licença

Ainda não definida. Todos os direitos reservados ao autor.
