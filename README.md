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
| `WEB_ORIGIN` | Origens do CORS, separadas por vírgula (em deploy, a URL da Vercel) |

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

---

## Deploy

O frontend vai para a Vercel e a API para o Railway. Como ficam em domínios
diferentes, a sessão só funciona com o cookie configurado para cross-site — a
API faz isso automaticamente quando `BETTER_AUTH_URL` é `https`.

### API no Railway

O Railway detecta o monorepo e usa o Railpack (não o Dockerfile). Isso funciona:
o script de build do `apps/api` roda `prisma generate` antes do `tsc`, então o
Prisma Client existe em qualquer builder.

> Se preferir o Dockerfile, configure o builder como Dockerfile apontando para
> `apps/api/Dockerfile`. O comportamento é equivalente, com a diferença de que o
> entrypoint do Docker também roda `prisma db push` a cada boot.

Variáveis:

| Variável | Valor |
|---|---|
| `DATABASE_URL` | Connection string do Neon |
| `BETTER_AUTH_SECRET` | `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | A URL pública da própria API (ex.: `https://vistto-api.up.railway.app`) |
| `WEB_ORIGIN` | A URL da Vercel (ex.: `https://vistto.vercel.app`) |
| `R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Credenciais do R2 |

Não defina `PORT`: o Railway injeta a dele, e o servidor já respeita.

### Web na Vercel

| Configuração | Valor |
|---|---|
| Root Directory | `apps/web` |
| `NEXT_PUBLIC_API_URL` | A URL da API no Railway |

`NEXT_PUBLIC_API_URL` é lida em tempo de build — ao trocá-la, refaça o deploy.

### Ordem

1. Suba a API no Railway e anote a URL
2. Faça o deploy na Vercel com `NEXT_PUBLIC_API_URL` apontando para ela
3. Volte ao Railway e ajuste `WEB_ORIGIN` e `BETTER_AUTH_URL` com as URLs finais
4. Teste o login: se ele retorna 200 mas as telas dão 401, o problema é o cookie
   cross-site — confira `BETTER_AUTH_URL` (precisa ser `https`)

> Com o Railpack, o start é `node dist/server.js` e o `prisma db push` **não**
> roda no deploy. Como o schema já está aplicado no Neon, não há problema; ao
> alterar o schema, rode o push manualmente antes de publicar.
