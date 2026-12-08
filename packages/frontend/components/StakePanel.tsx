'use client'

import { useState } from 'react'
import { useAccount, usePublicClient, useReadContract, useWriteContract } from 'wagmi'
import { formatEther, parseEther, type Address } from 'viem'
import { addresses, erc20Abi, stakingAbi } from '@/lib/contracts'

export default function StakePanel() {
  const { address } = useAccount()
  const publicClient = usePublicClient()
  const { writeContractAsync } = useWriteContract()
  const [amount, setAmount] = useState('100')
  const [busy, setBusy] = useState(false)

  const { data: staked } = useReadContract({
    address: addresses.staking,
    abi: stakingAbi,
    functionName: 'staked',
    args: address ? [address as Address] : undefined,
    query: { enabled: !!address },
  })

  const stake = async () => {
    if (!address || !publicClient) return
    setBusy(true)
    try {
      const value = parseEther(amount)
      const allowance = (await publicClient.readContract({
        address: addresses.wct,
        abi: erc20Abi,
        functionName: 'allowance',
        args: [address, addresses.staking],
      })) as bigint

      if (allowance < value) {
        const hash = await writeContractAsync({
          address: addresses.wct,
          abi: erc20Abi,
          functionName: 'approve',
          args: [addresses.staking, value],
        })
        await publicClient.waitForTransactionReceipt({ hash })
      }

      const hash = await writeContractAsync({
        address: addresses.staking,
        abi: stakingAbi,
        functionName: 'stake',
        args: [value],
      })
      await publicClient.waitForTransactionReceipt({ hash })
      alert('质押成功，会员 NFT 已铸造')
    } catch (error) {
      console.error(error)
      alert('质押失败，请查看控制台')
    } finally {
      setBusy(false)
    }
  }

  const unstake = async () => {
    if (!address || !publicClient) return
    setBusy(true)
    try {
      const hash = await writeContractAsync({
        address: addresses.staking,
        abi: stakingAbi,
        functionName: 'unstake',
      })
      await publicClient.waitForTransactionReceipt({ hash })
      alert('已解押，会员 NFT 已销毁')
    } catch (error) {
      console.error(error)
      alert('解押失败，请查看控制台')
    } finally {
      setBusy(false)
    }
  }

  const stakedValue = staked ? formatEther(staked as bigint) : '0'

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ background: 'var(--bg-soft)', border: '1px solid var(--border-soft)', borderRadius: 12, padding: 18 }}>
        <p className="muted" style={{ fontSize: 13 }}>当前质押</p>
        <p className="stat-num" style={{ color: 'var(--mint)', marginTop: 6 }}>{stakedValue} <span style={{ fontSize: 15, color: 'var(--muted)' }}>WCT</span></p>
      </div>
      <div>
        <label className="muted" style={{ display: 'block', fontSize: 13, marginBottom: 8 }}>质押数量（最低 100）</label>
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="质押数量，最低 100"
          className="field"
        />
      </div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button onClick={stake} disabled={!address || busy} className="btn btn-primary">
          {busy ? '提交中...' : '质押并铸造会员 NFT'}
        </button>
        <button onClick={unstake} disabled={!address || busy || stakedValue === '0'} className="btn btn-ghost">
          解押
        </button>
      </div>
    </div>
  )
}
