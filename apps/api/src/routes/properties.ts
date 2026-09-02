import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { DeleteObjectsCommand } from '@aws-sdk/client-s3'
import { prisma } from '../lib/prisma'
import { auth } from '../lib/auth'
import { r2, R2_BUCKET, isR2Configured } from '../lib/r2'

interface CreatePropertyBody {
  address: string
  neighborhood: string
  city: string
  state: string
  rentValue: number
  tenantName?: string
  tenantEmail?: string
  agencyName?: string
  contractStart?: string
  contractEnd?: string
  status?: string
}

type UpdatePropertyBody = Partial<CreatePropertyBody>

interface CreateEventBody {
  type: string
  description: string
  amount?: number
  date: string
}

export async function propertiesRoutes(app: FastifyInstance) {
  // Middleware to check auth on all property routes
  app.addHook('preHandler', async (request, reply) => {
    const session = await auth.api.getSession({
      headers: new Headers(request.headers as Record<string, string>),
    })
    if (!session) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }
    // Attach user to request
    ;(request as any).user = session.user
  })

  // GET /properties - list all properties for logged user
  app.get('/', async (request, reply) => {
    const user = (request as any).user
    const properties = await prisma.property.findMany({
      where: { userId: user.id },
      include: {
        events: {
          orderBy: { date: 'desc' },
          take: 1,
        },
        _count: { select: { events: true } },
      },
      orderBy: { createdAt: 'desc' },
    })
    return reply.send(properties)
  })

  // GET /properties/summary - consolidated dashboard for the whole portfolio.
  // Registered before /:id so the static segment wins the route match.
  app.get('/summary', async (request, reply) => {
    const user = (request as any).user

    const properties = await prisma.property.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        address: true,
        rentValue: true,
        status: true,
        contractEnd: true,
      },
    })

    const occupied = properties.filter((p) => p.status === 'OCCUPIED')
    const monthlyRent = occupied.reduce((acc, p) => acc + Number(p.rentValue), 0)

    // Last 12 months of financial events, aggregated per month.
    const since = new Date()
    since.setMonth(since.getMonth() - 11)
    since.setDate(1)
    since.setHours(0, 0, 0, 0)

    const events = await prisma.event.findMany({
      where: {
        property: { userId: user.id },
        date: { gte: since },
        type: { in: ['RENT_RECEIVED', 'TRANSFER_MADE', 'IPTU_PAID'] },
      },
      select: { type: true, amount: true, date: true },
      orderBy: { date: 'asc' },
    })

    const buckets = new Map<string, { month: string; received: number; transferred: number; iptu: number }>()
    for (let i = 0; i < 12; i++) {
      const d = new Date(since)
      d.setMonth(since.getMonth() + i)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      buckets.set(key, { month: key, received: 0, transferred: 0, iptu: 0 })
    }

    for (const e of events) {
      const key = `${e.date.getFullYear()}-${String(e.date.getMonth() + 1).padStart(2, '0')}`
      const bucket = buckets.get(key)
      if (!bucket) continue
      const value = Number(e.amount ?? 0)
      if (e.type === 'RENT_RECEIVED') bucket.received += value
      else if (e.type === 'TRANSFER_MADE') bucket.transferred += value
      else if (e.type === 'IPTU_PAID') bucket.iptu += value
    }

    const monthly = Array.from(buckets.values())
    const totals = monthly.reduce(
      (acc, m) => ({
        received: acc.received + m.received,
        transferred: acc.transferred + m.transferred,
        iptu: acc.iptu + m.iptu,
      }),
      { received: 0, transferred: 0, iptu: 0 },
    )

    // Contract expiry was the single most requested feature in the abr/2026
    // survey (100% of respondents), so it gets first-class treatment here.
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const expiringContracts = properties
      .filter((p) => p.contractEnd != null)
      .map((p) => {
        const end = new Date(p.contractEnd as Date)
        const daysLeft = Math.ceil((end.getTime() - today.getTime()) / 86400000)
        return { id: p.id, address: p.address, contractEnd: p.contractEnd, daysLeft }
      })
      .filter((c) => c.daysLeft <= 90)
      .sort((a, b) => a.daysLeft - b.daysLeft)

    return reply.send({
      totalProperties: properties.length,
      occupied: occupied.length,
      vacant: properties.length - occupied.length,
      monthlyRent,
      monthly,
      totals,
      expiringContracts,
    })
  })

  // GET /properties/:id - property detail with events
  app.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const user = (request as any).user
    const property = await prisma.property.findFirst({
      where: { id: request.params.id, userId: user.id },
      include: {
        events: {
          orderBy: { date: 'desc' },
        },
      },
    })
    if (!property) {
      return reply.status(404).send({ error: 'Property not found' })
    }
    return reply.send(property)
  })

  // POST /properties - create property
  app.post<{ Body: CreatePropertyBody }>('/', async (request: FastifyRequest<{ Body: CreatePropertyBody }>, reply: FastifyReply) => {
    const user = (request as any).user
    const {
      address, neighborhood, city, state,
      rentValue, tenantName, tenantEmail,
      agencyName, contractStart, contractEnd, status,
    } = request.body

    const property = await prisma.property.create({
      data: {
        userId: user.id,
        address,
        neighborhood,
        city,
        state,
        rentValue,
        tenantName,
        tenantEmail,
        agencyName,
        contractStart: contractStart ? new Date(contractStart) : null,
        contractEnd: contractEnd ? new Date(contractEnd) : null,
        status: status ?? 'OCCUPIED',
      },
    })
    return reply.status(201).send(property)
  })

  // PATCH /properties/:id - update property
  app.patch<{ Params: { id: string }; Body: UpdatePropertyBody }>(
    '/:id',
    async (request: FastifyRequest<{ Params: { id: string }; Body: UpdatePropertyBody }>, reply: FastifyReply) => {
      const user = (request as any).user
      const existing = await prisma.property.findFirst({
        where: { id: request.params.id, userId: user.id },
        select: { id: true },
      })
      if (!existing) {
        return reply.status(404).send({ error: 'Property not found' })
      }

      const body = request.body ?? {}
      const data: Record<string, unknown> = {}

      // Only copy fields actually present in the payload, so a partial update
      // never blanks out a column the client did not mention.
      for (const key of ['address', 'neighborhood', 'city', 'state', 'tenantName', 'tenantEmail', 'agencyName', 'status'] as const) {
        if (body[key] !== undefined) data[key] = body[key]
      }
      if (body.rentValue !== undefined) data.rentValue = body.rentValue
      if (body.contractStart !== undefined) {
        data.contractStart = body.contractStart ? new Date(body.contractStart) : null
      }
      if (body.contractEnd !== undefined) {
        data.contractEnd = body.contractEnd ? new Date(body.contractEnd) : null
      }

      if (Object.keys(data).length === 0) {
        return reply.status(400).send({ error: 'Nenhum campo para atualizar.' })
      }

      const property = await prisma.property.update({
        where: { id: existing.id },
        data,
      })
      return reply.send(property)
    },
  )

  // DELETE /properties/:id - remove property (events cascade)
  app.delete<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const user = (request as any).user
    const property = await prisma.property.findFirst({
      where: { id: request.params.id, userId: user.id },
      select: { id: true },
    })
    if (!property) {
      return reply.status(404).send({ error: 'Property not found' })
    }
    // Prisma cascades the Document rows, but the objects in R2 are outside the
    // database and would be orphaned - billed forever with nothing pointing at
    // them. Remove them first, then delete the property.
    const documents = await prisma.document.findMany({
      where: { propertyId: property.id },
      select: { storageKey: true },
    })

    if (documents.length > 0) {
      if (!isR2Configured || !r2) {
        return reply.status(503).send({
          error: 'Este imovel possui documentos e o Cloudflare R2 nao esta configurado. '
            + 'Configure as credenciais para excluir o imovel sem deixar arquivos orfaos.',
        })
      }
      await r2.send(
        new DeleteObjectsCommand({
          Bucket: R2_BUCKET,
          Delete: { Objects: documents.map((d) => ({ Key: d.storageKey })) },
        }),
      )
    }

    await prisma.property.delete({ where: { id: property.id } })
    return reply.status(204).send()
  })

  // DELETE /properties/:id/events/:eventId - remove a single event
  app.delete<{ Params: { id: string; eventId: string } }>(
    '/:id/events/:eventId',
    async (request, reply) => {
      const user = (request as any).user
      const event = await prisma.event.findFirst({
        where: {
          id: request.params.eventId,
          propertyId: request.params.id,
          property: { userId: user.id },
        },
        select: { id: true },
      })
      if (!event) {
        return reply.status(404).send({ error: 'Event not found' })
      }
      await prisma.event.delete({ where: { id: event.id } })
      return reply.status(204).send()
    },
  )

  // POST /properties/:id/events - add event to property
  app.post<{ Params: { id: string }; Body: CreateEventBody }>('/:id/events', async (request: FastifyRequest<{ Params: { id: string }; Body: CreateEventBody }>, reply: FastifyReply) => {
    const user = (request as any).user
    const property = await prisma.property.findFirst({
      where: { id: request.params.id, userId: user.id },
    })
    if (!property) {
      return reply.status(404).send({ error: 'Property not found' })
    }
    const { type, description, amount, date } = request.body
    const event = await prisma.event.create({
      data: {
        propertyId: property.id,
        type,
        description,
        amount: amount ?? null,
        date: new Date(date),
      },
    })
    return reply.status(201).send(event)
  })
}
