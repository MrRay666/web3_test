//! 纯函数聚合层：把原始事件流折叠成统计报告。
//!
//! 这一层不碰网络、不碰 RPC，因此可以离线跑单元测试，
//! 也是作品集里最值得展示的「可测试性设计」。

use std::collections::HashMap;

use alloy::primitives::Address;
use chrono::Utc;

use crate::types::{AccountStats, AnalyticsReport, StakeEvent, TipEvent};

/// 地址 -> (累计 wei, 次数)
type Accum = HashMap<Address, (u128, u64)>;

fn add(acc: &mut Accum, who: Address, amount: u128) {
    let entry = acc.entry(who).or_insert((0, 0));
    entry.0 += amount;
    entry.1 += 1;
}

/// 把 accumulator 排序成 Top N 列表。
///
/// 排序键：(金额降序, 地址升序)。第二关键字保证相同金额时输出稳定，
/// 这对可复现的报表/测试很重要。
fn top_n(acc: &Accum, n: usize) -> Vec<AccountStats> {
    let mut rows: Vec<_> = acc
        .iter()
        .map(|(&addr, &(total, count))| (addr, total, count))
        .collect();
    rows.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
    rows.into_iter()
        .take(n)
        .map(|(addr, total, count)| AccountStats::new(addr, total, count))
        .collect()
}

/// 聚合主函数：一次遍历同时算出所有指标。
pub fn aggregate(
    tips: &[TipEvent],
    stakes: &[StakeEvent],
    chain_id: u64,
    tipjar: Address,
    staking: Address,
    from_block: u64,
    to_block: u64,
    top: usize,
) -> AnalyticsReport {
    let mut by_creator: Accum = HashMap::new();
    let mut by_tipper: Accum = HashMap::new();
    let mut by_staker: Accum = HashMap::new();

    let mut total_tipped_wei = 0u128;
    for tip in tips {
        total_tipped_wei += tip.amount;
        add(&mut by_creator, tip.to, tip.amount);
        add(&mut by_tipper, tip.from, tip.amount);
    }

    let mut total_staked_wei = 0u128;
    for stake in stakes {
        total_staked_wei += stake.amount;
        add(&mut by_staker, stake.from, stake.amount);
    }

    AnalyticsReport {
        generated_at: Utc::now(),
        chain_id,
        tipjar: format!("{tipjar:#x}"),
        staking: format!("{staking:#x}"),
        from_block,
        to_block,
        tip_count: tips.len() as u64,
        total_tipped_wei,
        total_tipped: crate::types::format_ether(total_tipped_wei),
        unique_tippers: by_tipper.len(),
        unique_creators: by_creator.len(),
        stake_count: stakes.len() as u64,
        total_staked_wei,
        total_staked: crate::types::format_ether(total_staked_wei),
        unique_stakers: by_staker.len(),
        top_creators: top_n(&by_creator, top),
        top_tippers: top_n(&by_tipper, top),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use alloy::primitives::address;

    fn tip(from: Address, to: Address, amount: u128) -> TipEvent {
        TipEvent {
            id: 0,
            from,
            to,
            amount,
            message: String::new(),
            block_number: 0,
            tx_hash: String::new(),
        }
    }

    fn stake(from: Address, amount: u128) -> StakeEvent {
        StakeEvent {
            from,
            amount,
            block_number: 0,
        }
    }

    #[test]
    fn aggregates_tips_and_ranks_creators() {
        let alice = address!("0000000000000000000000000000000000000001");
        let bob = address!("0000000000000000000000000000000000000002");
        let creator = address!("0000000000000000000000000000000000000009");
        let zero = Address::ZERO;

        let tips = vec![
            tip(alice, creator, 5 * 10u128.pow(18)),
            tip(bob, creator, 3 * 10u128.pow(18)),
            tip(alice, creator, 2 * 10u128.pow(18)),
        ];
        let report = aggregate(&tips, &[], 11155111, zero, zero, 0, 100, 10);

        assert_eq!(report.tip_count, 3);
        assert_eq!(report.total_tipped_wei, 10 * 10u128.pow(18));
        assert_eq!(report.total_tipped, "10");
        assert_eq!(report.unique_tippers, 2);
        assert_eq!(report.unique_creators, 1);
        assert_eq!(report.top_creators[0].address, format!("{creator:#x}"));
        assert_eq!(report.top_creators[0].count, 3);
        assert_eq!(report.top_tippers[0].address, format!("{alice:#x}"));
        assert_eq!(report.top_tippers[0].total, "7");
    }

    #[test]
    fn top_n_break_ties_by_address_for_stable_output() {
        let a = address!("0000000000000000000000000000000000000001");
        let b = address!("0000000000000000000000000000000000000002");
        let c = address!("0000000000000000000000000000000000000003");
        let zero = Address::ZERO;

        // 三个创作者金额相同，输出必须按地址升序稳定排序
        let tips = vec![tip(a, c, 100), tip(a, b, 100), tip(a, a, 100)];
        let report = aggregate(&tips, &[], 1, zero, zero, 0, 1, 3);

        assert_eq!(report.top_creators[0].address, format!("{a:#x}"));
        assert_eq!(report.top_creators[1].address, format!("{b:#x}"));
        assert_eq!(report.top_creators[2].address, format!("{c:#x}"));
    }

    #[test]
    fn aggregates_staking_separately() {
        let alice = address!("0000000000000000000000000000000000000001");
        let bob = address!("0000000000000000000000000000000000000002");
        let zero = Address::ZERO;

        let stakes = vec![stake(alice, 100), stake(alice, 50), stake(bob, 20)];
        let report = aggregate(&[], &stakes, 1, zero, zero, 0, 1, 10);

        assert_eq!(report.stake_count, 3);
        assert_eq!(report.total_staked_wei, 170);
        assert_eq!(report.unique_stakers, 2);
        assert_eq!(report.top_tippers.len(), 0);
    }

    #[test]
    fn empty_input_produces_zeroed_report() {
        let zero = Address::ZERO;
        let report = aggregate(&[], &[], 1, zero, zero, 0, 0, 10);
        assert_eq!(report.tip_count, 0);
        assert_eq!(report.total_tipped, "0");
        assert!(report.top_creators.is_empty());
    }
}
