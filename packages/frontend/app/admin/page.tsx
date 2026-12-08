'use client'

import { useEffect, useState } from 'react'
import { api, clearToken } from '@/lib/api'

export default function AdminPage() {
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (typeof window !== 'undefined' && !window.localStorage.getItem('hy4_token')) {
      setError('请先连接钱包并完成登录，且地址在 ADMIN_ADDRESSES 中')
      return
    }
    api.getAdminOverview().then(setData).catch((err) => setError(String(err)))
  }, [])

  const cards = data ? [
    { label: '用户数', value: data.users, color: 'var(--accent)' },
    { label: '内容数', value: data.posts, color: 'var(--mint)' },
    { label: '打赏数', value: data.tips, color: 'var(--amber)' },
    { label: '质押事件', value: data.stakes, color: 'var(--txt)' },
    { label: '已索引区块', value: data.indexedBlock, color: 'var(--muted)' },
  ] : []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 10 }}>Operations</div>
          <h1 style={{ fontSize: 30, fontWeight: 600, letterSpacing: '-.02em' }}>管理后台</h1>
        </div>
        <button onClick={() => { clearToken(); location.reload() }} className="btn btn-ghost btn-sm">
          退出登录
        </button>
      </div>
      {error && (
        <div style={{ background: 'rgba(255,107,122,.08)', border: '1px solid rgba(255,107,122,.3)', borderRadius: 12, padding: 18, color: 'var(--danger)', fontSize: 14 }}>
          {error}
        </div>
      )}
      {data && (
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))' }}>
          {cards.map((c) => (
            <div key={c.label} className="panel panel-hover">
              <p className="muted" style={{ fontSize: 13 }}>{c.label}</p>
              <p className="stat-num" style={{ color: c.color, marginTop: 8 }}>{String(c.value)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
