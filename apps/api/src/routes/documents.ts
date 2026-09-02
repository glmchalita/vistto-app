import { FastifyInstance } from 'fastify'
import {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { prisma } from '../lib/prisma'
import { auth } from '../lib/auth'
import { r2, R2_BUCKET, isR2Configured, buildStorageKey } from '../lib/r2'

const MAX_FILE_BYTES = 10 * 1024 * 1024 // 10 MB
const ALLOWED_TYPES = ['application/pdf']

export async function documentsRoutes(app: FastifyInstance) {
  app.addHook('preHandler', async (request, reply) => {
    const session = await auth.api.getSession({
      headers: new Headers(request.headers as Record<string, string>),
    })
    if (!session) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }
    ;(request as any).user = session.user
  })

  // Guard every route behind the R2 configuration so a missing credential
  // surfaces as a clear 503 instead of an opaque SDK crash.
  app.addHook('preHandler', async (_request, reply) => {
    if (!isR2Configured || !r2) {
      return reply.status(503).send({
        error: 'Cofre digital indisponivel: credenciais do Cloudflare R2 nao configuradas.',
      })
    }
  })

  // GET /properties/:propertyId/documents
  app.get<{ Params: { propertyId: string } }>(
    '/properties/:propertyId/documents',
    async (request, reply) => {
      const user = (request as any).user
      const property = await prisma.property.findFirst({
        where: { id: request.params.propertyId, userId: user.id },
        select: { id: true },
      })
      if (!property) {
        return reply.status(404).send({ error: 'Property not found' })
      }
      const documents = await prisma.document.findMany({
        where: { propertyId: property.id },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          contentType: true,
          size: true,
          createdAt: true,
        },
      })
      return reply.send(documents)
    },
  )

  // POST /properties/:propertyId/documents  (multipart/form-data, campo "file")
  app.post<{ Params: { propertyId: string } }>(
    '/properties/:propertyId/documents',
    async (request, reply) => {
      const user = (request as any).user
      const property = await prisma.property.findFirst({
        where: { id: request.params.propertyId, userId: user.id },
        select: { id: true },
      })
      if (!property) {
        return reply.status(404).send({ error: 'Property not found' })
      }

      const file = await request.file()
      if (!file) {
        return reply.status(400).send({ error: 'Arquivo ausente (campo "file").' })
      }
      if (!ALLOWED_TYPES.includes(file.mimetype)) {
        return reply
          .status(415)
          .send({ error: 'Apenas arquivos PDF sao aceitos no cofre digital.' })
      }

      const buffer = await file.toBuffer()

      // @fastify/multipart truncates past the configured limit instead of
      // throwing, so the flag has to be checked explicitly.
      if (file.file.truncated || buffer.byteLength > MAX_FILE_BYTES) {
        return reply.status(413).send({ error: 'Arquivo excede o limite de 10 MB.' })
      }

      const storageKey = buildStorageKey(user.id, property.id, file.filename)

      await r2!.send(
        new PutObjectCommand({
          Bucket: R2_BUCKET,
          Key: storageKey,
          Body: buffer,
          ContentType: file.mimetype,
        }),
      )

      const document = await prisma.document.create({
        data: {
          propertyId: property.id,
          name: file.filename,
          storageKey,
          contentType: file.mimetype,
          size: buffer.byteLength,
        },
        select: {
          id: true,
          name: true,
          contentType: true,
          size: true,
          createdAt: true,
        },
      })

      return reply.status(201).send(document)
    },
  )

  // GET /documents/:id/download -> URL assinada de curta duracao
  app.get<{ Params: { id: string } }>('/documents/:id/download', async (request, reply) => {
    const user = (request as any).user
    const document = await prisma.document.findFirst({
      where: { id: request.params.id, property: { userId: user.id } },
    })
    if (!document) {
      return reply.status(404).send({ error: 'Document not found' })
    }

    const url = await getSignedUrl(
      r2!,
      new GetObjectCommand({
        Bucket: R2_BUCKET,
        Key: document.storageKey,
        ResponseContentDisposition: `attachment; filename="${document.name}"`,
      }),
      { expiresIn: 300 },
    )

    return reply.send({ url, expiresIn: 300 })
  })

  // DELETE /documents/:id
  app.delete<{ Params: { id: string } }>('/documents/:id', async (request, reply) => {
    const user = (request as any).user
    const document = await prisma.document.findFirst({
      where: { id: request.params.id, property: { userId: user.id } },
    })
    if (!document) {
      return reply.status(404).send({ error: 'Document not found' })
    }

    await r2!.send(
      new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: document.storageKey }),
    )
    await prisma.document.delete({ where: { id: document.id } })

    return reply.status(204).send()
  })
}
