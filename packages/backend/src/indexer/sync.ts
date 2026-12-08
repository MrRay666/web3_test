import { createPublicClient, http } from 'viem'
import { config } from '../config'
import { prisma } from '../db'
import { tipEvent, stakedEvent, unstakedEvent } from './abis'

const client = createPublicClient({ transport: http(config.rpcUrl) })
const MAX_RANGE = 5_000n

function eventId(txHash: string, logIndex: number) {
  return `${config.chainId}-${txHash}-${logIndex}`
}

export async function syncOnce() {
  const cursor = await prisma.cursor.upsert({
    where: { id: 'main' },
    create: { id: 'main', lastBlock: 0n },
    update: {},
  })

  const latest = await client.getBlockNumber()
  const fromBlock = cursor.lastBlock + 1n
  if (fromBlock > latest) return { synced: 0, from: fromBlock.toString(), to: latest.toString() }

  const toBlock = fromBlock + MAX_RANGE - 1n < latest ? fromBlock + MAX_RANGE - 1n : latest
  const blockCache = new Map<string, bigint>()

  const getTimestamp = async (blockNumber: bigint) => {
    const key = blockNumber.toString()
    if (!blockCache.has(key)) {
      const block = await client.getBlock({ blockNumber })
      blockCache.set(key, block.timestamp)
    }
    return new Date(Number(blockCache.get(key)!) * 1000)
  }

  let synced = 0

  const tipLogs = await client.getLogs({
    address: config.addresses.tipJar as `0x${string}`,
    event: tipEvent,
    fromBlock,
    toBlock,
  })
  for (const log of tipLogs) {
    const args = log.args
    if (!args.from || !args.to || args.amount === undefined) continue
    const id = eventId(log.transactionHash, log.logIndex)
    await prisma.tip.upsert({
      where: { eventId: id },
      create: {
        chainId: config.chainId,
        eventId: id,
        txHash: log.transactionHash,
        fromAddress: args.from.toLowerCase(),
        toAddress: args.to.toLowerCase(),
        amount: args.amount.toString(),
        message: args.message ?? null,
        timestamp: await getTimestamp(log.blockNumber),
      },
      update: {},
    })
    synced++
  }

  for (const [event, type] of [[stakedEvent, 'STAKE'], [unstakedEvent, 'UNSTAKE']] as const) {
    const logs = await client.getLogs({
      address: config.addresses.staking as `0x${string}`,
      event,
      fromBlock,
      toBlock,
    })
    for (const log of logs) {
      const args = log.args
      if (!args.user || args.amount === undefined) continue
      const id = eventId(log.transactionHash, log.logIndex)
      await prisma.stake.upsert({
        where: { eventId: id },
        create: {
          chainId: config.chainId,
          eventId: id,
          txHash: log.transactionHash,
          address: args.user.toLowerCase(),
          amount: args.amount.toString(),
          tokenId: args.tokenId === undefined ? null : Number(args.tokenId),
          type,
          timestamp: await getTimestamp(log.blockNumber),
        },
        update: {},
      })
      synced++
    }
  }

  await prisma.cursor.update({ where: { id: 'main' }, data: { lastBlock: toBlock } })
  return { synced, from: fromBlock.toString(), to: toBlock.toString() }
}
