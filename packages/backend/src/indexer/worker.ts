import { syncOnce } from './sync'

const interval = Number(process.env.INDEXER_POLL_INTERVAL || 3000)

async function main() {
  console.log(`[indexer] start, interval=${interval}ms`)
  const tick = async () => {
    try {
      const result = await syncOnce()
      if (result.synced > 0) console.log('[indexer] synced', result)
    } catch (err) {
      console.error('[indexer] error', err)
    }
  }

  await tick()
  const timer = setInterval(tick, interval)
  process.on('SIGINT', () => {
    clearInterval(timer)
    process.exit(0)
  })
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
