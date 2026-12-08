import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../db'
import { currentUser, requireAuth } from '../middleware/auth'

const listQuery = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(50).default(20),
})
const createBody = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1).max(20000),
})

export function registerPostRoutes(app: FastifyInstance) {
  app.get('/posts', async (request) => {
    const { page, limit } = listQuery.parse(request.query)
    const [items, total] = await Promise.all([
      prisma.post.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { author: { select: { address: true } } },
      }),
      prisma.post.count(),
    ])
    return { items, total, page, limit }
  })

  app.get('/posts/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const post = await prisma.post.findUnique({
      where: { id },
      include: { author: { select: { address: true } } },
    })
    if (!post) return reply.code(404).send({ error: 'Post not found' })
    return post
  })

  app.post('/posts', { preHandler: requireAuth }, async (request, reply) => {
    const parsed = createBody.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid body' })
    const user = currentUser(request)
    const post = await prisma.post.create({
      data: { title: parsed.data.title, content: parsed.data.content, authorId: user.id },
    })
    return reply.code(201).send(post)
  })

  app.delete('/posts/:id', { preHandler: requireAuth }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const user = currentUser(request)
    const post = await prisma.post.findUnique({ where: { id } })
    if (!post) return reply.code(404).send({ error: 'Post not found' })
    if (post.authorId !== user.id) return reply.code(403).send({ error: 'Forbidden' })
    await prisma.post.delete({ where: { id } })
    return { ok: true }
  })
}
