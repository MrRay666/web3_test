//! 链上数据抓取层：用 alloy RPC 扫描合约事件日志。
//!
//! 生产要点：
//! - 分页扫描，避免单次 eth_getLogs 返回过多被 RPC 限流。
//! - 只取需要的 event signature topic，不拉全量日志。
//! - 解码失败的单条日志跳过并记 warn，不让一条脏数据拖垮整批任务。

use alloy::{
    network::Ethereum,
    primitives::Address,
    providers::{Provider, RootProvider},
    rpc::types::Filter,
    sol_types::SolEvent,
    transports::http::{Client, Http},
};
use anyhow::{Context, Result};
use tracing::warn;

use crate::types::{StakeEvent, TipEvent};

// 与 packages/contracts/contracts/TipJar.sol 和 CreatorStaking.sol 的 event 签名保持一致
alloy::sol! {
    #[sol(rpc)]
    interface ITipJar {
        event Tipped(
            uint256 indexed id,
            address indexed from,
            address indexed to,
            uint256 amount,
            string message
        );
    }

    #[sol(rpc)]
    interface ICreatorStaking {
        event Staked(address indexed user, uint256 amount, uint256 tokenId);
    }
}

/// Provider 具体类型：HTTP transport + 默认 Ethereum 网络
pub type RpcProvider = RootProvider<Http<Client>, Ethereum>;

/// 分页边界：闭区间 [cursor, end]，并把 page_size 兜底为至少 1 防止下溢。
fn page_end(cursor: u64, to_block: u64, page_size: u64) -> u64 {
    let step = page_size.max(1);
    cursor.saturating_add(step - 1).min(to_block)
}

/// 抓取打赏事件（TipJar.Tipped）。
pub async fn fetch_tips(
    provider: &RpcProvider,
    tipjar: Address,
    from_block: u64,
    to_block: u64,
    page_size: u64,
) -> Result<Vec<TipEvent>> {
    let mut out = Vec::new();
    let mut cursor = from_block;

    while cursor <= to_block {
        let end = page_end(cursor, to_block, page_size);
        let filter = Filter::new()
            .address(tipjar)
            .event_signature(ITipJar::Tipped::SIGNATURE_HASH)
            .from_block(cursor)
            .to_block(end);

        let logs = provider
            .get_logs(&filter)
            .await
            .with_context(|| format!("scanning Tipped logs in blocks {cursor}..={end}"))?;

        for log in logs {
            match ITipJar::Tipped::decode_log(&log.inner) {
                Ok(ev) => out.push(TipEvent {
                    id: ev.id,
                    from: ev.from,
                    to: ev.to,
                    amount: ev.amount.to::<u128>(),
                    message: ev.message,
                    block_number: log.block_number.unwrap_or_default(),
                    tx_hash: format!("{:?}", log.transaction_hash.unwrap_or_default()),
                }),
                Err(err) => warn!(?err, "skip undecodable Tipped log"),
            }
        }

        if end == to_block {
            break;
        }
        cursor = end + 1;
    }

    Ok(out)
}

/// 抓取质押事件（CreatorStaking.Staked）。
pub async fn fetch_stakes(
    provider: &RpcProvider,
    staking: Address,
    from_block: u64,
    to_block: u64,
    page_size: u64,
) -> Result<Vec<StakeEvent>> {
    let mut out = Vec::new();
    let mut cursor = from_block;

    while cursor <= to_block {
        let end = page_end(cursor, to_block, page_size);
        let filter = Filter::new()
            .address(staking)
            .event_signature(ICreatorStaking::Staked::SIGNATURE_HASH)
            .from_block(cursor)
            .to_block(end);

        let logs = provider
            .get_logs(&filter)
            .await
            .with_context(|| format!("scanning Staked logs in blocks {cursor}..={end}"))?;

        for log in logs {
            match ICreatorStaking::Staked::decode_log(&log.inner) {
                Ok(ev) => out.push(StakeEvent {
                    from: ev.user,
                    amount: ev.amount.to::<u128>(),
                    block_number: log.block_number.unwrap_or_default(),
                }),
                Err(err) => warn!(?err, "skip undecodable Staked log"),
            }
        }

        if end == to_block {
            break;
        }
        cursor = end + 1;
    }

    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn page_end_handles_bounds() {
        assert_eq!(page_end(0, 100, 30), 29);
        assert_eq!(page_end(30, 100, 30), 59);
        assert_eq!(page_end(90, 100, 30), 100);
        assert_eq!(page_end(5, 100, 0), 5); // page_size 0 兜底为 1
        assert_eq!(page_end(5, 5, 10), 5);
    }

    #[test]
    fn event_signatures_match_contract_abi() {
        // 若合约 event 字段改了，这里会先失败，提醒同步更新 ABI
        assert_eq!(
            ITipJar::Tipped::SIGNATURE,
            "Tipped(uint256,address,address,uint256,string)"
        );
        assert_eq!(
            ICreatorStaking::Staked::SIGNATURE,
            "Staked(address,uint256,uint256)"
        );
    }
}
