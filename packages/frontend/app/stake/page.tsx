import StakePanel from '@/components/StakePanel'

export default function StakePage() {
  return (
    <div style={{ maxWidth: 640 }}>
      <div className="eyebrow" style={{ marginBottom: 14 }}>Membership</div>
      <h1 style={{ fontSize: 32, fontWeight: 600, letterSpacing: '-.02em', marginBottom: 12 }}>
        质押 WCT，成为会员
      </h1>
      <p className="muted" style={{ fontSize: 15, marginBottom: 32 }}>
        质押满 100 WCT 即铸造一枚会员 NFT；解押时自动销毁并退回本金。
      </p>
      <StakePanel />
    </div>
  )
}
