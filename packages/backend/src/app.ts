import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import { config } from './config'
import { registerAuthRoutes } from './routes/auth'
import { registerUserRoutes } from './routes/users'
import { registerPostRoutes } from './routes/posts'
import { registerTipRoutes } from './routes/tips'
import { registerStakeRoutes } from './routes/stakes'
import { registerAdminRoutes } from './routes/admin'

export async function buildApp() {
  const app = Fastify({ logger: true })

  await app.register(cors, { origin: true, credentials: true })
  await app.register(jwt, { secret: config.jwtSecret })

  app.get('/health', async () => ({ ok: true, service: 'hy4-backend', time: new Date().toISOString() }))

  registerAuthRoutes(app)
  registerUserRoutes(app)
  registerPostRoutes(app)
  registerTipRoutes(app)
  registerStakeRoutes(app)
  registerAdminRoutes(app)

  return app
}
