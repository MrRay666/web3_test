'use client'

import { useState } from 'react'
import { useAccount, usePublicClient, useWriteContract } from 'wagmi'
import { parseEther, type Address } from 'viem'
import { addresses, erc20Abi, tipJarAbi } from '@/lib/contracts'

export default function TipModal({ creator }: { creator: Address }) {
  const { address } = useAccount()
  const publicClient = usePublicClient()
  const { writeContractAsync } = useWriteContract()
  const [amount, setAmount] = useState('1')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const sendTip = async () => {
    if (!address || !publicClient) return
    setBusy(true)
    try {
      const value = parseEther(amount)
      const allowance = (await publicClient.readContract({
        address: addresses.wct,
        abi: erc20Abi,
        functionName: 'allowance',
        args: [address, addresses.tipJar],
      })) as bigint

      if (allowance < value) {
        const hash = await writeContractAsync({
          address: addresses.wct,
          abi: erc20Abi,
          functionName: 'approve',
          args: [addresses.tipJar, value],
        })
        await publicClient.waitForTransactionReceipt({ hash })
      }

      const hash = await writeContractAsync({
        address: addresses.tipJar,
        abi: tipJarAbi,
        functionName: 'tip',
        args: [creator, value, message],
      })
      await publicClient.waitForTransactionReceipt({ hash })
      alert('打赏成功，索引器稍后会同步记录')
    } catch (error) {
      console.error(error)
      alert('打赏失败，请查看控制台')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12, position: 'sticky', top: 88 }}>
      <div className="eyebrow" style={{ marginBottom: 4 }}>Support</div>
      <h3 style={{ fontSize: 15, fontWeight: 600 }}>用 WCT 打赏创作者</h3>
      <p className="muted" style={{ fontSize: 12.5 }}>打赏记录会上链，索引器随后同步到数据库。</p>
      <input
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="数量，如 1"
        className="field"
      />
      <input
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="留言（可选）"
        className="field"
      />
      <button onClick={sendTip} disabled={!address || busy} className="btn btn-primary">
        {busy ? '提交中...' : '打赏 WCT'}
      </button>
    </div>
  )
}
