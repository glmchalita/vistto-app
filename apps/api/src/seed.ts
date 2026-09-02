import { PrismaClient } from '@prisma/client'
import { DeleteObjectsCommand } from '@aws-sdk/client-s3'
import { auth } from './lib/auth'
import { r2, R2_BUCKET, isR2Configured } from './lib/r2'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create demo user via BetterAuth
  const existing = await prisma.user.findUnique({
    where: { email: 'guilherme@vistto.com.br' },
    include: { accounts: true },
  })

  // Only sign up when there is no usable credential account yet. Falling back to
  // a bare prisma.user.create() would produce a user that cannot log in.
  if (!existing || existing.accounts.length === 0) {
    if (existing) {
      // Half-seeded user from a previous failed run: remove it and start clean.
      await prisma.user.delete({ where: { id: existing.id } })
    }
    await auth.api.signUpEmail({
      body: {
        name: 'Guilherme Chalita',
        email: 'guilherme@vistto.com.br',
        password: 'vistto123',
      },
    })
  }

  const user = await prisma.user.findUnique({
    where: { email: 'guilherme@vistto.com.br' },
    include: { accounts: true },
  })

  if (!user || user.accounts.length === 0) {
    throw new Error('Seed falhou: usuario demo ficou sem conta de credencial (login nao funcionaria).')
  }

  // Clear existing data for idempotency. The R2 objects have to go first:
  // deleting the properties cascades the Document rows, and without this the
  // files would stay in the bucket with nothing pointing at them.
  const staleDocs = await prisma.document.findMany({
    where: { property: { userId: user.id } },
    select: { storageKey: true },
  })
  if (staleDocs.length > 0 && isR2Configured && r2) {
    await r2.send(
      new DeleteObjectsCommand({
        Bucket: R2_BUCKET,
        Delete: { Objects: staleDocs.map((d) => ({ Key: d.storageKey })) },
      }),
    )
    console.log(`${staleDocs.length} documento(s) removido(s) do R2.`)
  } else if (staleDocs.length > 0) {
    console.warn(
      `Atencao: ${staleDocs.length} documento(s) ficarao orfaos no R2 `
      + '(credenciais nao configuradas).',
    )
  }

  await prisma.event.deleteMany({ where: { property: { userId: user.id } } })
  await prisma.property.deleteMany({ where: { userId: user.id } })

  // Dates are generated relative to "today" so the demo always shows a live
  // portfolio: recent movement in the timeline and a contract close to expiry.
  const today = new Date()
  today.setHours(12, 0, 0, 0)

  const monthsAgo = (n: number, day: number) => {
    const d = new Date(today)
    d.setMonth(d.getMonth() - n)
    d.setDate(day)
    return d
  }
  const daysFromNow = (n: number) => {
    const d = new Date(today)
    d.setDate(d.getDate() + n)
    return d
  }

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
      contractStart: monthsAgo(22, 1),
      // Expires inside the 90-day window, so the dashboard alert has something
      // real to show - the single most requested feature in the abr/2026 survey.
      contractEnd: daysFromNow(45),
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
      contractStart: monthsAgo(8, 1),
      contractEnd: daysFromNow(480),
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

  const MONTH_NAMES = [
    'janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho',
    'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
  ]
  const monthLabel = (d: Date) => `${MONTH_NAMES[d.getMonth()]}/${d.getFullYear()}`

  // Six months of rent + transfer for each occupied property. The agency keeps
  // an 8% administration fee, which is why the transfer is lower than the rent.
  const occupied = [
    { property: prop1, rent: 2800, agency: 'Lello' },
    { property: prop2, rent: 5200, agency: 'CBRE' },
  ]

  for (const { property, rent, agency } of occupied) {
    for (let i = 5; i >= 0; i--) {
      const received = monthsAgo(i, 5)
      const transferred = monthsAgo(i, 7)
      await prisma.event.create({
        data: {
          propertyId: property.id,
          type: 'RENT_RECEIVED',
          description: `Aluguel de ${monthLabel(received)} recebido pela ${agency}`,
          amount: rent,
          date: received,
        },
      })
      await prisma.event.create({
        data: {
          propertyId: property.id,
          type: 'TRANSFER_MADE',
          description: `Repasse de ${monthLabel(transferred)} realizado pela ${agency}`,
          amount: Math.round(rent * 0.92),
          date: transferred,
        },
      })
    }
  }

  const iptuDate = monthsAgo(4, 20)
  await prisma.event.create({
    data: {
      propertyId: prop1.id,
      type: 'IPTU_PAID',
      description: `IPTU ${iptuDate.getFullYear()} - parcela 1/10 paga`,
      amount: 312,
      date: iptuDate,
    },
  })

  await prisma.event.create({
    data: {
      propertyId: prop2.id,
      type: 'CONTRACT_RENEWED',
      description: 'Contrato renovado por mais 24 meses',
      amount: null,
      date: monthsAgo(8, 15),
    },
  })

  await prisma.event.create({
    data: {
      propertyId: prop3.id,
      type: 'INSPECTION',
      description: 'Vistoria de saida realizada - imovel disponivel para locacao',
      amount: null,
      date: monthsAgo(2, 12),
    },
  })

  const eventCount = await prisma.event.count({ where: { property: { userId: user.id } } })
  console.log(`Seed concluido! 3 imoveis e ${eventCount} eventos criados.`)
  console.log('Login: guilherme@vistto.com.br / senha: vistto123')
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
