'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { type Address } from 'viem'
import { api } from '@/lib/api'
import TipModal from '@/components/TipModal'

export default function PostDetailPage() {
  const params = useParams<{ id: string }>()
  const [post, setPost] = useState<any>(null)

  useEffect(() => {
    api.getPost(params.id).then(setPost).catch(console.error)
  }, [params.id])

  if (!post) return <p className="muted" style={{ fontSize: 14 }}>加载中...</p>

  return (
    <div style={{ display: 'grid', gap: 20, gridTemplateColumns: 'minmax(0,1fr) 320px' }}>
      <article className="panel">
        <div className="eyebrow" style={{ marginBottom: 14 }}>Article</div>
        <h1 style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-.02em' }}>{post.title}</h1>
        <p className="dim mono" style={{ marginTop: 10, fontSize: 12 }}>by {post.author?.address}</p>
        <div style={{ marginTop: 28, whiteSpace: 'pre-wrap', lineHeight: 1.9, fontSize: 14, color: 'var(--txt)' }}>
          {post.content}
        </div>
      </article>
      <aside>
        <TipModal creator={post.author?.address as Address} />
      </aside>
    </div>
  )
}
