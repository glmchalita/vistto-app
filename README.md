# Vistto — Carteira de Imóveis

> PropTech B2C · Startup One FIAP 2026

App web para proprietários de imóveis acompanharem aluguéis, repasses, contratos e documentos em tempo real.

**Guilherme Hideki Takara Chalita — RM 561845**

---

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Frontend | Next.js 15 (App Router) + Tailwind CSS |
| Backend | Fastify 4 + BetterAuth |
| ORM | Prisma 5 |
| Banco de dados | **Neon Postgres** (serverless, AWS us-east-1) |
| Armazenamento | **Cloudflare R2** (cofre digital de PDFs) |
| Containerização | Docker Compose |

A partir da Fase 5 o projeto roda contra infraestrutura em nuvem. O Postgres local
continua disponível como perfil opcional do Docker Compose, para desenvolvimento
sem rede.

---

## Funcionalidades

- **Carteira consolidada** com receita mensal, imóveis ocupados e vagos
- **Alerta de contratos** vencendo em até 90 dias
- **Gráfico de fluxo** de aluguel recebido e repasse realizado nos últimos 12 meses
- **Linha do tempo** de eventos por imóvel (aluguel, repasse, IPTU, vistoria)
- **Cofre digital** de documentos em PDF no Cloudflare R2
- **Cadastro, edição e exclusão** de imóveis e eventos
- Tema claro e escuro

---

## Configuração

### 1. Clone e instale

```bash
git clone https://github.com/glmchalita/vistto-app.git
cd vistto-app
npm install
```

### 2. Configure as variáveis de ambiente

```bash
cp .env.example .env
```

Preencha o `.env`:

| Variável | Onde obter |
|---|---|
| `DATABASE_URL` | Painel do [Neon](https://neon.tech) → Connection string |
| `BETTER_AUTH_SECRET` | Gere com `openssl rand -base64 32` |
| `R2_ENDPOINT` | `https://<account_id>.r2.cloudflarestorage.com` |
| `R2_BUCKET` | Nome do bucket (ex.: `vistto`) |
| `R2_ACCESS_KEY_ID` | Cloudflare → R2 → Account Details → API Tokens → Manage |
| `R2_SECRET_ACCESS_KEY` | Exibida **uma única vez** na criação do token |

> O cofre digital é opcional no boot: sem as credenciais do R2 a API sobe
> normalmente e apenas as rotas de documentos respondem 503.

### 3. Prepare o banco

```bash
npx prisma db push --schema=packages/db/schema.prisma
npm run db:seed --workspace=apps/api
```

O seed cria 3 imóveis com eventos dos últimos 6 meses e um contrato próximo do
vencimento. As datas são relativas à execução, então a demonstração nunca fica
desatualizada.

### 4. Rode

```bash
npm run dev
```

- Frontend: http://localhost:3000
- API: http://localhost:3001

**Usuário de demonstração:** `guilherme@vistto.com.br` / `vistto123`
(ou crie sua própria conta em `/cadastro`)

---

## Rodar com Docker

```bash
docker compose up --build              # usa Neon + R2, lendo o .env
docker compose --profile local up      # sobe um Postgres local
```

Ao usar o perfil `local`, aponte `DATABASE_URL` para
`postgresql://vistto:vistto123@postgres:5432/vistto_db`.

---

## Estrutura

```
vistto-app/
├── apps/
│   ├── api/          Backend Fastify + BetterAuth
│   └── web/          Frontend Next.js 15
└── packages/
    └── db/           Schema Prisma compartilhado
```

---

## Rotas da API

| Método | Rota | Função |
|---|---|---|
| POST | `/api/auth/sign-up/email` | Cadastro |
| POST | `/api/auth/sign-in/email` | Login |
| GET | `/api/properties` | Carteira do usuário |
| GET | `/api/properties/summary` | Dashboard consolidado |
| GET | `/api/properties/:id` | Detalhe com linha do tempo |
| POST | `/api/properties` | Cadastrar imóvel |
| PATCH | `/api/properties/:id` | Editar imóvel |
| DELETE | `/api/properties/:id` | Excluir imóvel |
| POST | `/api/properties/:id/events` | Lançar evento |
| DELETE | `/api/properties/:id/events/:eventId` | Excluir evento |
| GET | `/api/properties/:id/documents` | Listar documentos |
| POST | `/api/properties/:id/documents` | Upload de PDF |
| GET | `/api/documents/:id/download` | URL assinada (5 min) |
| DELETE | `/api/documents/:id` | Excluir documento |
| GET | `/health` | Disponibilidade |

Todas as rotas de domínio exigem sessão válida e verificam que o recurso
pertence ao usuário autenticado.

---

## Telas

| Rota | Descrição |
|---|---|
| `/login` | Entrada na conta |
| `/cadastro` | Criação de conta |
| `/imoveis` | Carteira com dashboard consolidado |
| `/imoveis/[id]` | Detalhe, linha do tempo e cofre digital |
