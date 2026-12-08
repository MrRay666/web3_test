'use client'

import { useState } from 'react'
import { useAccount, useSignMessage } from 'wagmi'
import { api, setToken } from '@/lib/api'

export default function SiweButton() {
  const { address } = useAccount()
  const { signMessageAsync } = useSignMessage()
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const login = async () => {
    if (!address) return
    setLoading(true)
    try {
      const { message } = await api.getNonce(address)
      const signature = await signMessageAsync({ message })
      const result = await api.verify({ message, signature })
      setToken(result.token)
      setDone(true)
    } catch (error) {
      console.error(error)
      alert('登录失败，请查看控制台')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={login}
      disabled={!address || loading || done}
      className="btn btn-ghost btn-sm"
    >
      {done ? '已登录' : loading ? '签名中...' : '登录'}
    </button>
  )
}
