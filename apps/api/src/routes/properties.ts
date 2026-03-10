import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../lib/prisma'
import { auth } from '../lib/auth'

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
