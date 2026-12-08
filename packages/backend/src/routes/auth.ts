import { FastifyInstance } from 'fastify'
import { randomBytes } from 'crypto'
import { SiweMessage } from 'siwe'
import { z } from 'zod'
import { config } from '../config'
import { prisma } from '../db'

const nonceQuery = z.object({ address: z.string().regex(/^0x[a-fA-F0-9]{40}$/) })
const verifyBody = z.object({ message: z.string().min(1), signature: z.string().min(1) })

export function registerAuthRoutes(app: FastifyInstance) {
  app.get('/auth/nonce', async (request, reply) => {
    const parsed = nonceQuery.safeParse(request.query)
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid address' })

    const address = parsed.data.address.toLowerCase()
    const nonce = randomBytes(16).toString('hex')
    const message = new SiweMessage({
      domain: config.authDomain,
      address: parsed.data.address,
      statement: 'Sign in to Web3 Creator Hub',
      uri: config.authUri,
      version: '1',
      chainId: config.chainId,
      nonce,
    }).prepareMessage()

    await prisma.nonce.upsert({
      where: { address },
      create: { address, value: nonce, expiresAt: new Date(Date.now() + 5 * 60 * 1000) },
      update: { value: nonce, expiresAt: new Date(Date.now() + 5 * 60 * 1000) },
    })

    return { message, nonce }
  })

  app.post('/auth/verify', async (request, reply) => {
    const parsed = verifyBody.safeParse(request.body)
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid body' })

    let siweMessage: SiweMessage
    try {
      siweMessage = new SiweMessage(parsed.data.message)
    } catch {
      return reply.code(400).send({ error: 'Invalid SIWE message' })
    }

    const address = siweMessage.address.toLowerCase()
    const nonceRecord = await prisma.nonce.findUnique({ where: { address } })
    if (!nonceRecord || nonceRecord.expiresAt < new Date()) {
      return reply.code(400).send({ error: 'Nonce expired or not found' })
    }

    const verified = await siweMessage.verify({
      signature: parsed.data.signature,
      domain: config.authDomain,
      nonce: nonceRecord.value,
    })
    if (!verified.success || siweMessage.chainId !== config.chainId) {
      return reply.code(401).send({ error: 'Signature verification failed' })
    }

    const user = await prisma.user.upsert({
      where: { address },
      create: { address },
      update: {},
    })
    await prisma.nonce.delete({ where: { address } }).catch(() => undefined)

    const token = app.jwt.sign({ id: user.id, address })
    return { token, user: { id: user.id, address } }
  })
}
