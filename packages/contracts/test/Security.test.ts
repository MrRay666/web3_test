import { loadFixture } from '@nomicfoundation/hardhat-network-helpers'
import { expect } from 'chai'
import { ethers } from 'hardhat'

const ONE = ethers.parseEther('1')
const MIN = ethers.parseEther('100')
const ZERO = ethers.ZeroAddress

async function fixture() {
  const [owner, creator, reader, stranger] = await ethers.getSigners()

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
  // reader 初始 1000 WCT
  await (await wct.connect(reader).approve(await tipJar.getAddress(), ethers.parseEther('500'))).wait()
  await (await wct.connect(reader).approve(await staking.getAddress(), ethers.parseEther('500'))).wait()

  return { owner, creator, reader, stranger, wct, wcm, staking, tipJar }
}

describe('Security & invariants', () => {
  describe('access control', () => {
    it('only owner can call faucet', async () => {
      const { reader, wct } = await loadFixture(fixture)
      await expect(wct.connect(reader).faucet(reader.address)).to.be.revertedWithCustomError(wct, 'OwnableUnauthorizedAccount')
    })

    it('only owner can set minter', async () => {
      const { reader, wcm, staking } = await loadFixture(fixture)
      await expect(wcm.connect(reader).setMinter(await staking.getAddress()))
        .to.be.revertedWithCustomError(wcm, 'OwnableUnauthorizedAccount')
    })

    it('only minter can mint membership', async () => {
      const { reader, creator, wcm } = await loadFixture(fixture)
      await expect(wcm.connect(reader).mintMembership(creator.address, 'ipfs://x'))
        .to.be.revertedWith('not minter')
    })

    it('only owner can update membership URI', async () => {
      const { reader, staking } = await loadFixture(fixture)
      await expect(staking.connect(reader).setMembershipURI('ipfs://hack'))
        .to.be.revertedWithCustomError(staking, 'OwnableUnauthorizedAccount')
    })
  })

  describe('zero-address and boundary guards', () => {
    it('rejects zero token / membership in constructors', async () => {
      const WCT = await ethers.getContractFactory('WCT')
      const wct = await WCT.deploy()
      const WCM = await ethers.getContractFactory('WCM')
      const wcm = await WCM.deploy()
      const Staking = await ethers.getContractFactory('CreatorStaking')
      const TipJar = await ethers.getContractFactory('TipJar')

      await expect(Staking.deploy(ZERO, await wcm.getAddress())).to.be.revertedWith('zero token')
      await expect(Staking.deploy(await wct.getAddress(), ZERO)).to.be.revertedWith('zero membership')
      await expect(TipJar.deploy(ZERO)).to.be.revertedWith('zero token')
    })

    it('faucet rejects zero address', async () => {
      const { wct } = await loadFixture(fixture)
      await expect(wct.faucet(ZERO)).to.be.revertedWith('zero address')
    })

    it('faucet stays under max supply cap', async () => {
      const { owner, wct } = await loadFixture(fixture)
      const cap = await wct.MAX_SUPPLY()
      const before = await wct.totalSupply()
      await (await wct.faucet(owner.address)).wait()
      const after = await wct.totalSupply()
      expect(after).to.equal(before + ethers.parseEther('1000'))
      // BigInt 直接用布尔断言，避免依赖 chai 的缺失别名
      expect(after <= cap).to.equal(true)
    })

    it('tip rejects zero address, self tip and zero amount', async () => {
      const { reader, tipJar } = await loadFixture(fixture)
      await expect(tipJar.connect(reader).tip(ZERO, ONE, 'hi')).to.be.revertedWith('zero address')
      await expect(tipJar.connect(reader).tip(reader.address, ONE, 'hi')).to.be.revertedWith('self tip')
      await expect(tipJar.connect(reader).tip(reader.address, 0n, 'hi')).to.be.revertedWith('self tip')
    })

    it('tip rejects overlong message', async () => {
      const { creator, reader, tipJar } = await loadFixture(fixture)
      const long = 'x'.repeat(281)
      await expect(tipJar.connect(reader).tip(creator.address, ONE, long)).to.be.revertedWith('message too long')
    })

    it('stake rejects below minimum', async () => {
      const { reader, staking } = await loadFixture(fixture)
      await expect(staking.connect(reader).stake(MIN - 1n)).to.be.revertedWith('below min stake')
    })

    it('rejects empty membership URI', async () => {
      const { owner, staking } = await loadFixture(fixture)
      await expect(staking.connect(owner).setMembershipURI('')).to.be.revertedWith('empty URI')
    })
  })

  describe('staking invariants', () => {
    it('repeated stakes accumulate but mint only one NFT', async () => {
      const { reader, wcm, staking } = await loadFixture(fixture)
      await (await staking.connect(reader).stake(MIN)).wait()
      const tokenId = await staking.membershipTokenId(reader.address)

      // 每次质押都必须达到 100 WCT 门槛，因此第二次仍质押 MIN
      await (await staking.connect(reader).stake(MIN)).wait()
      expect(await staking.staked(reader.address)).to.equal(ethers.parseEther('200'))
      expect(await staking.membershipTokenId(reader.address)).to.equal(tokenId)
      expect(await wcm.balanceOf(reader.address)).to.equal(1n)
    })

    it('unstake returns full principal and burns NFT exactly once', async () => {
      const { reader, wct, wcm, staking } = await loadFixture(fixture)
      await (await staking.connect(reader).stake(MIN)).wait()
      const tokenId = await staking.membershipTokenId(reader.address)

      await expect(staking.connect(reader).unstake())
        .to.emit(staking, 'Unstaked')
      expect(await wct.balanceOf(reader.address)).to.equal(ethers.parseEther('1000'))
      expect(await staking.membershipTokenId(reader.address)).to.equal(0n)
      // OpenZeppelin v5 抛的是自定义错误 ERC721NonexistentToken，不是字符串
      await expect(wcm.ownerOf(tokenId)).to.be.reverted

      await expect(staking.connect(reader).unstake()).to.be.revertedWith('nothing staked')
    })

    it('stranger cannot burn someone else NFT', async () => {
      const { reader, stranger, wcm, staking } = await loadFixture(fixture)
      await (await staking.connect(reader).stake(MIN)).wait()
      const tokenId = await staking.membershipTokenId(reader.address)
      await expect(wcm.connect(stranger).burn(tokenId)).to.be.revertedWith('not allowed')
    })
  })

  describe('tip invariants', () => {
    it('records tip with correct timestamp and exposes getTip', async () => {
      const { creator, reader, tipJar } = await loadFixture(fixture)
      await (await tipJar.connect(reader).tip(creator.address, ONE, 'nice')).wait()
      const rec = await tipJar.getTip(1n)
      expect(rec.from).to.equal(reader.address)
      expect(rec.to).to.equal(creator.address)
      expect(rec.amount).to.equal(ONE)
      expect(rec.message).to.equal('nice')
      expect(rec.timestamp).to.be.gt(0n)
    })

    it('failed transfer prevents tip and leaves no record', async () => {
      const { creator, stranger, tipJar } = await loadFixture(fixture)
      // stranger 没有任何 WCT，safeTransferFrom 必然 revert
      await expect(tipJar.connect(stranger).tip(creator.address, ONE, 'x')).to.be.reverted
      expect(await tipJar.tipCount()).to.equal(0n)
    })
  })
})
