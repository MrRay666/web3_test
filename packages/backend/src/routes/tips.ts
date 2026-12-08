import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../db'

const listQuery = z.object({ address: z.string().optional() })

export function registerTipRoutes(app: FastifyInstance) {
  app.get('/tips', async (request) => {
    const { address } = listQuery.parse(request.query)
    const where = address
      ? { OR: [{ fromAddress: address.toLowerCase() }, { toAddress: address.toLowerCase() }] }
      : {}
    const items = await prisma.tip.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: 100,
    })
    return { items }
  })

  app.get('/tips/stats', async () => {
    const tips = await prisma.tip.findMany({ select: { amount: true } })
    const totalWei = tips.reduce((sum, tip) => sum + BigInt(tip.amount), 0n)
    return { count: tips.length, totalWei: totalWei.toString() }
  })
}
