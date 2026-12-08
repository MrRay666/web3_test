import { parseAbiItem } from 'viem'

export const tipEvent = parseAbiItem(
  'event Tipped(uint256 indexed id, address indexed from, address indexed to, uint256 amount, string message)',
)

export const stakedEvent = parseAbiItem(
  'event Staked(address indexed user, uint256 amount, uint256 tokenId)',
)

export const unstakedEvent = parseAbiItem(
  'event Unstaked(address indexed user, uint256 amount, uint256 tokenId)',
)
