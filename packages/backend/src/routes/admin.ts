import { FastifyInstance } from 'fastify'
import { prisma } from '../db'
import { requireAdmin } from '../middleware/auth'

export function registerAdminRoutes(app: FastifyInstance) {
  app.get('/admin/overview', { preHandler: requireAdmin }, async () => {
    const [users, posts, tips, stakes, cursor] = await Promise.all([
      prisma.user.count(),
      prisma.post.count(),
      prisma.tip.count(),
      prisma.stake.count(),
      prisma.cursor.findUnique({ where: { id: 'main' } }),
    ])
    return {
      users,
      posts,
      tips,
      stakes,
      indexedBlock: cursor?.lastBlock.toString() ?? '0',
    }
  })
}
