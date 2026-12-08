'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import PostCard from '@/components/PostCard'

export default function HomePage() {
  const [posts, setPosts] = useState<any[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    api.getPosts()
      .then((data) => setPosts(data.items))
      .catch((err) => setError(String(err)))
  }, [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 48 }}>
      <section style={{ position: 'relative', overflow: 'hidden' }}>
        <div className="eyebrow" style={{ marginBottom: 20 }}>On-chain creator economy</div>
        <h1 style={{ fontSize: 48, lineHeight: 1.15, fontWeight: 650, letterSpacing: '-.03em', marginBottom: 20 }}>
          让创作被<span style={{ color: 'var(--accent)' }}>链上激励</span>
        </h1>
        <p className="muted" style={{ fontSize: 17, maxWidth: 620, marginBottom: 32 }}>
          发布内容、用代币打赏喜欢的创作者、质押代币铸造会员 NFT。资产与规则在链上，体验与数据在链下。
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link href="/stake" className="btn btn-primary">去质押 <span>→</span></Link>
          <Link href="/admin" className="btn btn-ghost">管理后台</Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 14, marginTop: 48 }}>
          {[
            { n: '5', l: '架构分层', c: 'var(--accent)' },
            { n: '4', l: '链上合约', c: 'var(--mint)' },
            { n: '3', l: '编程语言', c: 'var(--amber)' },
            { n: '7+', l: '工程文档', c: 'var(--txt)' },
          ].map((m) => (
            <div key={m.l} className="panel" style={{ padding: 20 }}>
              <div className="stat-num" style={{ color: m.c }}>{m.n}</div>
              <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>{m.l}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 style={{ fontSize: 22, fontWeight: 600 }}>最新内容</h2>
          <span className="tag">FEED</span>
        </div>
        {error && <p style={{ color: 'var(--danger)', fontSize: 14, marginBottom: 16 }}>加载失败：{error}</p>}
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))' }}>
          {posts.map((post) => <PostCard key={post.id} post={post} />)}
          {posts.length === 0 && !error && (
            <div className="panel dim" style={{ fontSize: 14 }}>
              暂无内容。先在后端创建一篇文章，或运行 <span className="mono">prisma db seed</span> 填充示例数据。
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
