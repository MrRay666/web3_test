import Link from 'next/link'

export default function PostCard({ post }: { post: any }) {
  return (
    <article className="panel panel-hover" style={{ display: 'flex', flexDirection: 'column', minHeight: 180 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span className="tag">POST #{String(post.id).slice(0, 8)}</span>
        <span className="dim mono" style={{ fontSize: 11 }}>WCT</span>
      </div>
      <Link href={`/posts/${post.id}`} style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.4, transition: 'color .2s' }}>
        {post.title}
      </Link>
      <p className="muted" style={{ marginTop: 10, fontSize: 13, lineHeight: 1.6, flex: 1, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {post.content}
      </p>
      <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border-soft)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="dim mono" style={{ fontSize: 11 }}>
          by {post.author?.address?.slice(0, 8)}...{post.author?.address?.slice(-4)}
        </span>
        <Link href={`/posts/${post.id}`} style={{ color: 'var(--accent)', fontSize: 12 }}>阅读 →</Link>
      </div>
    </article>
  )
}
