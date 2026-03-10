import { PrismaClient } from '@prisma/client'
import { auth } from './lib/auth'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create demo user via BetterAuth
  const ctx = await auth.api.signUpEmail({
    body: {
      name: 'Guilherme Chalita',
      email: 'guilherme@vistto.com.br',
      password: 'vistto123',
    },
  }).catch(() => null)

  // Get or find the user
  let user = await prisma.user.findUnique({
    where: { email: 'guilherme@vistto.com.br' },
  })

  if (!user) {
    user = await prisma.user.create({
      data: {
        name: 'Guilherme Chalita',
        email: 'guilherme@vistto.com.br',
        emailVerified: true,
      },
    })
  }

  // Clear existing data for idempotency
  await prisma.event.deleteMany({ where: { property: { userId: user.id } } })
  await prisma.property.deleteMany({ where: { userId: user.id } })

  // Create properties
  const prop1 = await prisma.property.create({
    data: {
      userId: user.id,
      address: 'Rua das Palmeiras, 142 - Apto 31',
      neighborhood: 'Pinheiros',
      city: 'Sao Paulo',
      state: 'SP',
      rentValue: 2800,
      status: 'OCCUPIED',
      tenantName: 'Carlos Eduardo Souza',
      tenantEmail: 'carlos.souza@email.com',
      agencyName: 'Lello Imoveis',
      contractStart: new Date('2023-03-01'),
      contractEnd: new Date('2025-03-01'),
    },
  })

  const prop2 = await prisma.property.create({
    data: {
      userId: user.id,
      address: 'Av. Brigadeiro Faria Lima, 3477 - Sala 92',
      neighborhood: 'Itaim Bibi',
      city: 'Sao Paulo',
      state: 'SP',
      rentValue: 5200,
      status: 'OCCUPIED',
      tenantName: 'Tech Solutions Ltda',
      tenantEmail: 'admin@techsolutions.com',
      agencyName: 'CBRE Brasil',
      contractStart: new Date('2024-01-01'),
      contractEnd: new Date('2026-01-01'),
    },
  })

  const prop3 = await prisma.property.create({
    data: {
      userId: user.id,
      address: 'Rua Coronel Melo de Oliveira, 87',
      neighborhood: 'Perdizes',
      city: 'Sao Paulo',
      state: 'SP',
      rentValue: 1900,
      status: 'VACANT',
      tenantName: null,
      agencyName: 'Imobiliaria Pacaembu',
      contractStart: null,
      contractEnd: null,
    },
  })

  // Events for prop1
  const eventsP1 = [
    { type: 'RENT_RECEIVED', description: 'Aluguel de marco/2026 recebido pela Lello', amount: 2800, date: new Date('2026-03-05') },
    { type: 'TRANSFER_MADE', description: 'Repasse de marco/2026 realizado pela Lello', amount: 2576, date: new Date('2026-03-07') },
    { type: 'RENT_RECEIVED', description: 'Aluguel de fevereiro/2026 recebido pela Lello', amount: 2800, date: new Date('2026-02-05') },
    { type: 'TRANSFER_MADE', description: 'Repasse de fevereiro/2026 realizado pela Lello', amount: 2576, date: new Date('2026-02-07') },
    { type: 'IPTU_PAID', description: 'IPTU 2026 - parcela 1/10 paga', amount: 312, date: new Date('2026-01-20') },
    { type: 'RENT_RECEIVED', description: 'Aluguel de janeiro/2026 recebido pela Lello', amount: 2800, date: new Date('2026-01-05') },
  ]

  for (const e of eventsP1) {
    await prisma.event.create({ data: { ...e, propertyId: prop1.id, type: e.type as any } })
  }

  // Events for prop2
  const eventsP2 = [
    { type: 'RENT_RECEIVED', description: 'Aluguel de marco/2026 recebido pela CBRE', amount: 5200, date: new Date('2026-03-03') },
    { type: 'TRANSFER_MADE', description: 'Repasse de marco/2026 realizado pela CBRE', amount: 4784, date: new Date('2026-03-05') },
    { type: 'RENT_RECEIVED', description: 'Aluguel de fevereiro/2026 recebido pela CBRE', amount: 5200, date: new Date('2026-02-03') },
    { type: 'CONTRACT_RENEWED', description: 'Contrato renovado por mais 24 meses', amount: null, date: new Date('2026-01-15') },
  ]

  for (const e of eventsP2) {
    await prisma.event.create({ data: { ...e, propertyId: prop2.id, type: e.type as any } })
  }

  console.log('Seed concluido!')
  console.log('Login: guilherme@vistto.com.br / senha: vistto123')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
