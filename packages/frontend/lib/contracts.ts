import { erc20Abi, parseAbi, type Address } from 'viem'

export const addresses = {
  wct: (process.env.NEXT_PUBLIC_WCT_ADDRESS || '0x0000000000000000000000000000000000000000') as Address,
  wcm: (process.env.NEXT_PUBLIC_WCM_ADDRESS || '0x0000000000000000000000000000000000000000') as Address,
  staking: (process.env.NEXT_PUBLIC_STAKING_ADDRESS || '0x0000000000000000000000000000000000000000') as Address,
  tipJar: (process.env.NEXT_PUBLIC_TIPJAR_ADDRESS || '0x0000000000000000000000000000000000000000') as Address,
}

export { erc20Abi }

export const tipJarAbi = parseAbi([
  'function tip(address to, uint256 amount, string message)',
  'event Tipped(uint256 indexed id, address indexed from, address indexed to, uint256 amount, string message)',
])

export const stakingAbi = parseAbi([
  'function stake(uint256 amount)',
  'function unstake()',
  'function staked(address) view returns (uint256)',
  'function membershipTokenId(address) view returns (uint256)',
  'event Staked(address indexed user, uint256 amount, uint256 tokenId)',
  'event Unstaked(address indexed user, uint256 amount, uint256 tokenId)',
])
