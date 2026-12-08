import { FastifyReply, FastifyRequest } from 'fastify'
import { config } from '../config'

export type AuthUser = { id: string; address: string }

export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify()
  } catch {
    reply.code(401).send({ error: 'Unauthorized' })
  }
}

export async function requireAdmin(request: FastifyRequest, reply: FastifyReply) {
  await requireAuth(request, reply)
  if (reply.sent) return
  const user = (request as FastifyRequest & { user: AuthUser }).user
  if (!config.adminAddresses.includes(user.address.toLowerCase())) {
    reply.code(403).send({ error: 'Forbidden' })
  }
}

export function currentUser(request: FastifyRequest): AuthUser {
  return (request as FastifyRequest & { user: AuthUser }).user
}
