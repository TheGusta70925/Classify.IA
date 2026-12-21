# Documentação Técnica — Classify.IA

Este documento reúne os detalhes técnicos, configurações, endpoints, contas padrão e comandos de teste do **Classify.IA**.

**Princípio central:** a IA sugere o setor, a categoria, o marcador de reclamação, os sinais de risco e o assunto; regras determinísticas em código definem a prioridade e o destino final, de forma auditável e testável.

---

## Arquitetura e Estrutura Completa

Monorepo com **API** e **Worker** desacoplados sobre o mesmo banco PostgreSQL (`pg-boss` dispensa Redis).

```text
.
├── backend/
│   ├── migrations/              # Schema versionado (departamentos, setores, usuarios, atendimentos, classificacoes, revisoes, eventos, configuracoes)
│   ├── seeds/                   # Dados iniciais (departamentos, setores e usuários padrão)
│   ├── scripts/
│   │   └── avaliar-ia.js        # Executa avaliação da IA com os 50 exemplos rotulados
│   ├── src/
│   │   ├── modules/
│   │   │   ├── admin/           # CRUD administrativo e endpoint /metricas
│   │   │   ├── atendimentos/    # Criação, consulta por protocolo, listagem, respostas e máquina de estados
│   │   │   ├── auth/            # Sessão por cookie, CSRF, RBAC e hash de senha
│   │   │   ├── classificacao/   # Adaptador de IA, fila pg-boss, mascaramento, prompt e avaliação
│   │   │   ├── revisao/         # Fluxo de revisão humana e setores ativos
│   │   │   └── roteamento/      # Regras puras (risco, prioridade, roteador, schema da resposta)
│   │   ├── shared/              # Config, db, erros, langfuse, logger e rate-limit
│   │   ├── server.js            # Processo da API Fastify
│   │   └── worker.js            # Processo do worker de classificação e reenfileiramento
│   └── tests/
│       ├── fixtures/            # exemplos-rotulados.json (50 exemplos)
│       ├── unit/
│       └── integration/
├── frontend/
│   └── src/
│       ├── components/          # AppShell, Navbar, BrandLogo, badges e estados de lista
│       ├── features/
│       │   ├── atendimentos/    # CentralAtendimentos (fila + chat + ações por perfil)
│       │   └── chat/            # ChatCliente (formulário público + acompanhamento por protocolo)
│       ├── pages/               # LoginPage, DashboardPage, AtendimentosPage, AdminPage, SuportePage
│       └── services/            # Clientes HTTP da API
└── docker-compose.yml           # PostgreSQL, Langfuse, migrations, API, worker e frontend
```

---

## Execução Detalhada

### Opção 1: Docker Compose

Sobe **PostgreSQL**, **Langfuse**, **migrations + seeds**, **API**, **Worker** e **Frontend**:

```bash
npm run dev:docker
```

Para parar os containers:

```bash
npm run dev:docker:down
```

Para subir com o banco zerado:

```bash
docker compose --profile app down -v
docker compose --profile app up --build
```

Serviços disponíveis:
- **Frontend:** `http://localhost:5173`
- **API:** `http://localhost:3000/api/v1/health`
- **Langfuse:** `http://localhost:3100`

### Opção 2: Execução local (sem Docker para API/Worker/Web)

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Configure o arquivo `.env` na raiz (veja a seção de variáveis abaixo).
3. Garanta que o PostgreSQL esteja rodando e aplique migrations e seeds:
   ```bash
   npm run migrate:latest
   npm run seed:run
   ```
4. Inicie API, worker e frontend em desenvolvimento:
   ```bash
   npm run dev
   ```
   Ou separadamente: `npm run dev:api`, `npm run dev:worker` e `npm run dev:web`.

---

## Variáveis de Ambiente

Principais variáveis utilizadas no `.env`:

| Variável | Descrição | Padrão |
| --- | --- | --- |
| `NODE_ENV` | Ambiente (`development` / `production`) | `development` |
| `PORT` | Porta da API | `3000` |
| `DATABASE_URL` | Connection string do PostgreSQL | `postgres://postgres:postgres@localhost:5432/atendimento` |
| `SESSION_SECRET` | Segredo de sessão (≥ 32 caracteres em produção) | — |
| `SESSION_TTL_HOURS` | Duração da sessão em horas | `8` |
| `CORS_ORIGIN` | Origem permitida do frontend | `http://localhost:5173` |
| `AI_PROVIDER` | Provedor de IA (`gemini` ou compatível OpenAI) | `gemini` |
| `AI_API_KEY` | Chave de API do provedor de IA | `""` |
| `AI_MODEL` | Modelo da LLM | `gemini-2.5-flash` |
| `AI_BASE_URL` | URL base opcional para provedores compatíveis | `""` |
| `AI_TIMEOUT_MS` | Timeout de chamada à IA (ms) | `15000` |
| `AI_SHADOW_MODE` | Quando `true`, envia toda classificação para revisão humana | `false` |
| `AI_AUTO_SECTORS` | Lista separada por vírgula de setores automáticos (vazio = todos) | `""` |
| `REQUEUE_STUCK_MINUTES` | Tempo para reenfileirar atendimentos parados | `5` |
| `LANGFUSE_PUBLIC_KEY` | Chave pública do Langfuse | `""` |
| `LANGFUSE_SECRET_KEY` | Chave secreta do Langfuse | `""` |
| `LANGFUSE_BASE_URL` | URL do Langfuse | `https://cloud.langfuse.com` |

---

## Perfis e Contas Padrão (Seed)

A senha padrão para todas as contas criadas pelo seed é **`Senha@123`** (pode ser alterada via `SEED_DEFAULT_PASSWORD`):

| Perfil | E-mail | Departamento | Permissões principais |
| --- | --- | --- | --- |
| Administrador | `admin@classify.local` | — | Visão geral, gestão de usuários, setores, departamentos e configurações |
| Gestor | `gestor@classify.local` | — | Dashboard de indicadores e visão geral da operação |
| Revisor | `revisor@classify.local` | — | Fila de exceções (`EM_REVISAO`, `AGUARDANDO_IA`): confirmar IA, corrigir/encaminhar ou descartar |
| Atendente | `atendente.financeiro@classify.local` | Financeiro | Visualizar, responder, assumir, resolver ou devolver chamados do departamento |
| Atendente | `atendente.suporte@classify.local` | Suporte Técnico | Visualizar, responder, assumir, resolver ou devolver chamados do departamento |
| Atendente | `atendente.comercial@classify.local` | Comercial | Visualizar, responder, assumir, resolver ou devolver chamados do departamento |
| Atendente | `atendente.logistica@classify.local` | Logística | Visualizar, responder, assumir, resolver ou devolver chamados do departamento |

---

## Endpoints da API (`/api/v1`)

| Método e Rota | Descrição | Acesso |
| --- | --- | --- |
| `GET /health` | Healthcheck da API | Público |
| `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` | Autenticação e sessão | Público / Equipe |
| `POST /atendimentos` | Criar atendimento (idempotente, retorna protocolo) | Público |
| `GET /atendimentos/protocolo/:protocolo` | Consultar status e mensagens do chat | Público |
| `POST /atendimentos/protocolo/:protocolo/responder` | Enviar mensagem do cliente | Público |
| `GET /atendimentos` · `GET /atendimentos/:id` | Listar e detalhar atendimentos | Equipe |
| `POST /atendimentos/:id/assumir` | Assumir revisão ou atendimento | Revisor, Atendente |
| `POST /atendimentos/:id/revisao` | Confirmar IA, corrigir/encaminhar ou descartar | Revisor |
| `POST /atendimentos/:id/devolver` | Devolver atendimento para revisão | Atendente |
| `POST /atendimentos/:id/resolver` | Marcar atendimento como resolvido | Atendente |
| `POST /atendimentos/:id/responder` | Enviar mensagem da equipe | Equipe |
| `GET /setores` | Listar setores ativos | Equipe |
| `GET /metricas` | Indicadores agregados e alertas da fila | Gestor, Administrador |
| `GET, POST, PATCH /admin/departamentos` | Gerenciar departamentos | Administrador |
| `GET, POST, PATCH /admin/setores` | Gerenciar setores | Administrador |
| `GET, POST, PATCH /admin/usuarios` | Gerenciar usuários | Administrador |
| `GET, PATCH /admin/configuracoes` | Ajustar tempo de alerta da fila | Administrador |

---

## Testes e Avaliação da IA

```bash
# Testes unitários (backend)
npm test

# Testes de integração com PostgreSQL via Testcontainers
npm run test:integration --workspace=@atendimento/backend

# Avaliação da IA com os 50 exemplos rotulados (usa a LLM configurada no .env)
npm run eval:ia --workspace=@atendimento/backend

# Testes ponta a ponta (Playwright)
npm run test:e2e

# Build de produção do frontend
npm run build
```

---

Voltar para o [README.md](./README.md).

