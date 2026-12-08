import type { Metadata } from 'next'
import Link from 'next/link'
import './globals.css'
import Providers from '@/components/Providers'
import WalletButton from '@/components/WalletButton'
import SiweButton from '@/components/SiweButton'

export const metadata: Metadata = {
  title: 'Web3 Creator Hub',
  description: '链上创作激励平台：发布、打赏、质押、会员 NFT',
}

const navItems = [
  { href: '/', label: '内容' },
  { href: '/stake', label: '质押' },
  { href: '/admin', label: '管理' },
]

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <Providers>
          <header style={{ borderBottom: '1px solid var(--border)', background: 'rgba(10,14,23,.85)', backdropFilter: 'blur(12px)', position: 'sticky', top: 0, zIndex: 10 }}>
            <div className="shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
              <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: 'var(--mint)', boxShadow: '0 0 12px var(--mint)' }} />
                Web3 Creator Hub
              </Link>
              <nav style={{ display: 'flex', alignItems: 'center', gap: 24, fontSize: 14 }}>
                {navItems.map((item) => (
                  <Link key={item.href} href={item.href} className="muted" style={{ transition: 'color .2s' }}>
                    {item.label}
                  </Link>
                ))}
                <SiweButton />
                <WalletButton />
              </nav>
            </div>
          </header>
          <main className="shell" style={{ paddingTop: 48, paddingBottom: 80 }}>{children}</main>
          <footer style={{ borderTop: '1px solid var(--border)', padding: '28px 0', textAlign: 'center' }}>
            <div className="shell dim" style={{ fontSize: 13 }}>
              Web3 Creator Hub · 技术开发学习用途 · 请勿用于境内违规交易
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  )
}
