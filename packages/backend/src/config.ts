import dotenv from 'dotenv'
import path from 'path'

dotenv.config({ path: path.resolve(__dirname, '../.env') })

const num = (value: string | undefined, fallback: number) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export const config = {
  port: num(process.env.PORT, 4000),
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/hy4?schema=public',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret',
  authDomain: process.env.AUTH_DOMAIN || 'localhost:3000',
  authUri: process.env.AUTH_URI || 'http://localhost:3000',
  rpcUrl: process.env.RPC_URL || 'http://127.0.0.1:8545',
  chainId: num(process.env.CHAIN_ID, 31337),
  addresses: {
    wct: (process.env.WCT_ADDRESS || '').toLowerCase(),
    wcm: (process.env.WCM_ADDRESS || '').toLowerCase(),
    staking: (process.env.STAKING_ADDRESS || '').toLowerCase(),
    tipJar: (process.env.TIPJAR_ADDRESS || '').toLowerCase(),
  },
  adminAddresses: (process.env.ADMIN_ADDRESSES || '').split(',').map((a) => a.trim().toLowerCase()).filter(Boolean),
}
