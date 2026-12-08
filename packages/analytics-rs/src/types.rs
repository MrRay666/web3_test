//! 领域数据类型：链上原始事件的中间表示与聚合结果。
//!
//! 设计目标：
//! - 与具体 RPC 库解耦，方便单元测试（不需要真实节点）。
//! - 金额统一用最小单位 u128（wei）保存，展示时才转成人类可读格式，
//!   避免浮点误差——和合约端「绝不用 float 算钱」是同一条铁律。

use alloy::primitives::Address;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

/// 链上原始打赏事件（对应 TipJar.Tipped）
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TipEvent {
    pub id: u64,
    pub from: Address,
    pub to: Address,
    /// wei
    pub amount: u128,
    pub message: String,
    pub block_number: u64,
    pub tx_hash: String,
}

/// 链上原始质押事件（对应 CreatorStaking.Staked）
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct StakeEvent {
    pub from: Address,
    /// wei
    pub amount: u128,
    pub block_number: u64,
}

/// 单个地址在聚合结果中的画像
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct AccountStats {
    pub address: String,
    /// 累计金额（wei）
    pub total_wei: u128,
    /// 人类可读金额（18 位小数，最多 4 位精度）
    pub total: String,
    /// 交互次数
    pub count: u64,
}

/// 全局聚合报告
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct AnalyticsReport {
    pub generated_at: DateTime<Utc>,
    pub chain_id: u64,
    pub tipjar: String,
    pub staking: String,
    pub from_block: u64,
    pub to_block: u64,
    pub tip_count: u64,
    pub total_tipped_wei: u128,
    pub total_tipped: String,
    pub unique_tippers: usize,
    pub unique_creators: usize,
    pub stake_count: u64,
    pub total_staked_wei: u128,
    pub total_staked: String,
    pub unique_stakers: usize,
    /// 收到打赏最多的创作者，按金额降序
    pub top_creators: Vec<AccountStats>,
    /// 打赏最多的读者，按金额降序
    pub top_tippers: Vec<AccountStats>,
}

impl AccountStats {
    pub fn new(address: Address, total_wei: u128, count: u64) -> Self {
        Self {
            address: format!("{address:#x}"),
            total_wei,
            total: format_ether(total_wei),
            count,
        }
    }
}

/// 把 wei 转成人类可读的 token 数量。
///
/// 用手算整数除法而不是 f64，避免大数精度丢失：
/// 1234567890123456789 wei -> "1.2346"
pub fn format_ether(wei: u128) -> String {
    const DECIMALS: u128 = 1_000_000_000_000_000_000; // 1e18
    let whole = wei / DECIMALS;
    let frac = wei % DECIMALS;
    if frac == 0 {
        return whole.to_string();
    }
    // 取前 4 位小数，不足补零
    let frac4 = frac / 100_000_000_000_000; // 1e14
    format!("{whole}.{frac4:04}")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn format_ether_handles_common_values() {
        assert_eq!(format_ether(0), "0");
        assert_eq!(format_ether(1_000_000_000_000_000_000), "1");
        assert_eq!(format_ether(12_345_000_000_000_000_000), "12.345");
        assert_eq!(format_ether(1_234_567_890_123_456_789), "1.2345");
    }

    #[test]
    fn format_ether_never_uses_float_rounding() {
        // 1.99999 -> 截断到 1.9999，而不是四舍五入成 2.0000
        assert_eq!(format_ether(1_999_990_000_000_000_000_000), "1.9999");
    }
}
