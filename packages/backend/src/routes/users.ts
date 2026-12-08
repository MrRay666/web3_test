import { FastifyInstance } from 'fastify'
import { prisma } from '../db'
import { currentUser, requireAuth } from '../middleware/auth'

export function registerUserRoutes(app: FastifyInstance) {
  app.get('/users/me', { preHandler: requireAuth }, async (request) => {
    const user = currentUser(request)
    const record = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, address: true, createdAt: true },
    })
    return record
  })
}
