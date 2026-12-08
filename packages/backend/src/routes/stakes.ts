import { FastifyInstance } from 'fastify'
import { prisma } from '../db'

export function registerStakeRoutes(app: FastifyInstance) {
  app.get('/stakes/:address', async (request) => {
    const { address } = request.params as { address: string }
    const items = await prisma.stake.findMany({
      where: { address: address.toLowerCase() },
      orderBy: { timestamp: 'desc' },
      take: 100,
    })
    return { items }
  })

  app.get('/stakes/stats', async () => {
    const grouped = await prisma.stake.groupBy({
      by: ['type'],
      _count: { _all: true },
    })
    const uniqueStakers = await prisma.stake.groupBy({ by: ['address'] })
    return {
      events: grouped.map((g) => ({ type: g.type, count: g._count._all })),
      uniqueStakers: uniqueStakers.length,
    }
  })
}
