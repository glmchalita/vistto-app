import Fastify from 'fastify'
import cors from '@fastify/cors'
import cookie from '@fastify/cookie'
import multipart from '@fastify/multipart'
import { auth } from './lib/auth'
import { propertiesRoutes } from './routes/properties'
import { documentsRoutes } from './routes/documents'

const app = Fastify({ logger: true })

async function bootstrap() {
  // CORS — allow web app origin
  await app.register(cors, {
    origin: [
      'http://localhost:3000',
      'http://web:3000',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })

  // Cookies
  await app.register(cookie)

  // Multipart uploads (cofre digital de documentos)
  await app.register(multipart, {
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  })

  // BetterAuth handler — captures all /api/auth/* routes
  app.all('/api/auth/*', async (request, reply) => {
    const url = new URL(request.url, `http://${request.headers.host}`)
    const req = new Request(url.toString(), {
      method: request.method,
      headers: new Headers(request.headers as Record<string, string>),
      body: ['GET', 'HEAD'].includes(request.method)
        ? undefined
        : JSON.stringify(request.body),
    })
    const response = await auth.handler(req)
    reply.status(response.status)
    response.headers.forEach((value, key) => reply.header(key, value))
    const body = await response.text()
    return reply.send(body)
  })

  // Properties domain
  app.register(propertiesRoutes, { prefix: '/api/properties' })

  // Documents domain (cofre digital em Cloudflare R2)
  app.register(documentsRoutes, { prefix: '/api' })

  // Health check
  app.get('/health', async () => ({ status: 'ok', service: 'vistto-api' }))

  const port = Number(process.env.PORT ?? 3001)
  await app.listen({ port, host: '0.0.0.0' })
  console.log(`Vistto API running on http://0.0.0.0:${port}`)
}

bootstrap().catch((err) => {
  console.error(err)
  process.exit(1)
})
