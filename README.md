# Vistto — Carteira de Imóveis

> PropTech B2C · Startup One FIAP 2026

App web para proprietários de imóveis acompanharem aluguéis, repasses e contratos em tempo real.

---

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Frontend | Next.js 15 + Tailwind CSS |
| Backend | Fastify + BetterAuth |
| ORM | Prisma |
| Banco | PostgreSQL 16 |
| Infra local | Docker Compose |

---

## Rodar localmente

### Pré-requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado e rodando

### 1. Clone o repositório

```bash
git clone https://github.com/seu-usuario/vistto.git
cd vistto
```

### 2. Configure as variáveis de ambiente

```bash
cp .env.example .env
```

> Para rodar com Docker, não precisa alterar nada no `.env`.

### 3. Suba os containers

```bash
docker compose up --build
```

Na primeira vez, o processo vai:
1. Subir o PostgreSQL
2. Rodar as migrations do Prisma automaticamente
3. Iniciar a API na porta `3001`
4. Iniciar o frontend na porta `3000`

### 4. Popular o banco com dados de exemplo

Em outro terminal:

```bash
docker compose exec api node dist/seed.js
```

### 5. Acesse o app

- **Frontend:** http://localhost:3000
- **API:** http://localhost:3001/health

### Login de demonstração

| Campo | Valor |
|-------|-------|
| Email | guilherme@vistto.com.br |
| Senha | vistto123 |

---

## Estrutura do projeto

```
vistto/
├── apps/
│   ├── web/          # Next.js — frontend
│   └── api/          # Fastify — backend
├── packages/
│   └── db/           # Prisma schema compartilhado
├── docker-compose.yml
└── .env.example
```

---

## Telas implementadas (MVP Fase 1)

- `/login` — Autenticação com email e senha (BetterAuth)
- `/imoveis` — Carteira com visão consolidada e cards de resumo
- `/imoveis/[id]` — Detalhe do imóvel com linha do tempo de eventos

---

## Desenvolvimento local (sem Docker)

```bash
# Instalar dependências
npm install

# Subir apenas o banco via Docker
docker compose up postgres -d

# Rodar migrations
npm run db:migrate --workspace=apps/api

# Seed
npm run db:seed --workspace=apps/api

# Rodar API e web em paralelo
npm run dev
```
