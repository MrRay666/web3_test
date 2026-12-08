import { describe, expect, it } from 'vitest'
import { buildApp } from '../src/app'

describe('backend api', () => {
  it('health check', async () => {
    const app = await buildApp()
    const res = await app.inject({ method: 'GET', url: '/health' })
    expect(res.statusCode).toBe(200)
    expect(res.json().ok).toBe(true)
    await app.close()
  })
})
