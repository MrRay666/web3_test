import { getDefaultConfig } from '@rainbow-me/rainbowkit'
import { hardhat, sepolia } from 'wagmi/chains'
import { http } from 'viem'

const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID || 31337)
const chains = chainId === 11155111 ? [sepolia] : [hardhat]
const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || 'http://127.0.0.1:8545'

export const wagmiConfig = getDefaultConfig({
  appName: 'HY4 Creator Hub',
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'demo',
  chains,
  transports: {
    [chains[0].id]: http(rpcUrl),
  },
  ssr: true,
})
