import { loadFixture } from '@nomicfoundation/hardhat-network-helpers'
import { expect } from 'chai'
import { ethers } from 'hardhat'

async function deployFixture() {
  const [owner, creator, reader] = await ethers.getSigners()

  const WCT = await ethers.getContractFactory('WCT')
  const wct = await WCT.deploy()

  const WCM = await ethers.getContractFactory('WCM')
  const wcm = await WCM.deploy()

  const Staking = await ethers.getContractFactory('CreatorStaking')
  const staking = await Staking.deploy(await wct.getAddress(), await wcm.getAddress())

  const TipJar = await ethers.getContractFactory('TipJar')
  const tipJar = await TipJar.deploy(await wct.getAddress())

  await (await wcm.setMinter(await staking.getAddress())).wait()
  await (await wct.faucet(await reader.getAddress())).wait()

  return { owner, creator, reader, wct, wcm, staking, tipJar }
}

describe('Creator Hub contracts', () => {
  it('mints initial supply and faucet works', async () => {
    const { owner, wct } = await loadFixture(deployFixture)
    expect(await wct.balanceOf(owner.address)).to.equal(ethers.parseEther('100000'))
    await (await wct.faucet(owner.address)).wait()
    expect(await wct.balanceOf(owner.address)).to.equal(ethers.parseEther('101000'))
  })

  it('transfers WCT on tip and emits event', async () => {
    const { creator, reader, wct, tipJar } = await loadFixture(deployFixture)
    const amount = ethers.parseEther('10')
    await (await wct.connect(reader).approve(await tipJar.getAddress(), amount)).wait()
    await expect(tipJar.connect(reader).tip(creator.address, amount, 'great post'))
      .to.emit(tipJar, 'Tipped')
      .withArgs(1, reader.address, creator.address, amount, 'great post')
    expect(await wct.balanceOf(creator.address)).to.equal(amount)
  })

  it('mints membership on stake and burns on unstake', async () => {
    const { reader, wct, wcm, staking } = await loadFixture(deployFixture)
    const amount = ethers.parseEther('100')
    await (await wct.connect(reader).approve(await staking.getAddress(), amount)).wait()
    await (await staking.connect(reader).stake(amount)).wait()

    const tokenId = await staking.membershipTokenId(reader.address)
    expect(tokenId).to.equal(1n)
    expect(await wcm.ownerOf(tokenId)).to.equal(reader.address)
    expect(await staking.staked(reader.address)).to.equal(amount)

    await (await staking.connect(reader).unstake()).wait()
    expect(await wct.balanceOf(reader.address)).to.equal(ethers.parseEther('1000'))
    expect(await staking.staked(reader.address)).to.equal(0n)
    await expect(wcm.ownerOf(tokenId)).to.be.reverted
  })
})
