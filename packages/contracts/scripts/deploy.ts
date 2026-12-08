import { ethers } from 'hardhat'
import fs from 'fs'
import path from 'path'

async function main() {
  const network = (await ethers.provider.getNetwork()).name
  const [deployer] = await ethers.getSigners()
  console.log('Deploying with:', deployer.address, 'on', network)

  const WCT = await ethers.getContractFactory('WCT')
  const wct = await WCT.deploy()
  await wct.waitForDeployment()

  const WCM = await ethers.getContractFactory('WCM')
  const wcm = await WCM.deploy()
  await wcm.waitForDeployment()

  const Staking = await ethers.getContractFactory('CreatorStaking')
  const staking = await Staking.deploy(await wct.getAddress(), await wcm.getAddress())
  await staking.waitForDeployment()

  const TipJar = await ethers.getContractFactory('TipJar')
  const tipJar = await TipJar.deploy(await wct.getAddress())
  await tipJar.waitForDeployment()

  await (await wcm.setMinter(await staking.getAddress())).wait()

  const addresses = {
    network,
    deployer: deployer.address,
    WCT: await wct.getAddress(),
    WCM: await wcm.getAddress(),
    CreatorStaking: await staking.getAddress(),
    TipJar: await tipJar.getAddress(),
  }

  const outDir = path.join(__dirname, '..', 'deployments')
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, `${network}.json`), JSON.stringify(addresses, null, 2))
  console.log(JSON.stringify(addresses, null, 2))
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
