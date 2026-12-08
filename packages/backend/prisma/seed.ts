import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const demoAddress = '0x1111111111111111111111111111111111111111'
  const user = await prisma.user.upsert({
    where: { address: demoAddress },
    create: { address: demoAddress },
    update: {},
  })

  const count = await prisma.post.count({ where: { authorId: user.id } })
  if (count === 0) {
    await prisma.post.create({
      data: {
        authorId: user.id,
        title: '欢迎来到 Web3 Creator Hub',
        content: '这是第一条演示内容。连接钱包后可以用 WCT 打赏，也可以质押 WCT 铸造会员 NFT。',
      },
    })
  }
  console.log('Seed done')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
