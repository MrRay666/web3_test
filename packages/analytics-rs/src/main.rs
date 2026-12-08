//! # Creator Analytics
//!
//! Web3 Creator Hub 的链上数据分析 CLI，用 Rust + alloy-rs 构建。
//! 扫描 TipJar / CreatorStaking 的事件，输出创作者收入排行、打赏画像与质押概览。
//!
//! ```bash
//! cargo run -- --rpc https://rpc.sepolia.org \
//!   --tipjar 0x... --staking 0x... --from-block 0 --top 10 --json report.json
//! ```

mod chain;
mod stats;
mod types;

use std::path::PathBuf;

use alloy::{primitives::Address, providers::ProviderBuilder};
use anyhow::{Context, Result};
use url::Url;
use clap::{Parser, ValueEnum};

#[derive(Debug, Clone, Copy, ValueEnum)]
enum OutputFormat {
    /// 终端友好表格
    Table,
    /// 机器可读 JSON
    Json,
}

#[derive(Debug, Parser)]
#[command(
    name = "creator-analytics",
    version,
    about = "Scan Creator Hub on-chain events and produce an analytics report"
)]
struct Args {
    /// 以太坊 RPC 端点（支持 http/https）
    #[arg(long, env = "RPC_URL", default_value = "http://127.0.0.1:8545")]
    rpc: String,

    /// TipJar 合约地址
    #[arg(long, env = "TIPJAR_ADDRESS")]
    tipjar: Address,

    /// CreatorStaking 合约地址
    #[arg(long, env = "STAKING_ADDRESS")]
    staking: Address,

    /// 起始区块
    #[arg(long, default_value_t = 0)]
    from_block: u64,

    /// 结束区块，默认取最新
    #[arg(long)]
    to_block: Option<u64>,

    /// 每次 eth_getLogs 扫描的区块数
    #[arg(long, default_value_t = 2000)]
    page_size: u64,

    /// 排行榜展示条数
    #[arg(long, default_value_t = 10)]
    top: usize,

    /// 输出格式
    #[arg(long, value_enum, default_value_t = OutputFormat::Table)]
    format: OutputFormat,

    /// 写入 JSON 文件（可选）
    #[arg(long, short = 'o')]
    json: Option<PathBuf>,
}

#[tokio::main]
async fn main() -> Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "info".into()),
        )
        .init();

    let args = Args::parse();
    let url: Url = args.rpc.parse().with_context(|| "invalid RPC URL")?;
    let provider = ProviderBuilder::new().on_http(url);

    let chain_id = provider.get_chain_id().await?;
    let to_block = match args.to_block {
        Some(b) => b,
        None => provider.get_block_number().await?,
    };
    if args.from_block > to_block {
        anyhow::bail!(
            "from_block ({}) > to_block ({})",
            args.from_block,
            to_block
        );
    }

    tracing::info!(
        chain_id,
        from = args.from_block,
        to = to_block,
        "scanning events"
    );

    let tips = chain::fetch_tips(
        &provider,
        args.tipjar,
        args.from_block,
        to_block,
        args.page_size,
    )
    .await?;
    let stakes = chain::fetch_stakes(
        &provider,
        args.staking,
        args.from_block,
        to_block,
        args.page_size,
    )
    .await?;

    let report = stats::aggregate(
        &tips,
        &stakes,
        chain_id,
        args.tipjar,
        args.staking,
        args.from_block,
        to_block,
        args.top,
    );

    match args.format {
        OutputFormat::Table => print_table(&report),
        OutputFormat::Json => println!("{}", serde_json::to_string_pretty(&report)?),
    }

    if let Some(path) = &args.json {
        let json = serde_json::to_string_pretty(&report)?;
        std::fs::write(path, json)
            .with_context(|| format!("writing {}", path.display()))?;
        tracing::info!(path = %path.display(), "report written");
    }

    Ok(())
}

fn print_table(r: &types::AnalyticsReport) {
    println!("\n╭──────────────────────────────────────────────╮");
    println!("│  Creator Hub · 链上分析报告                  │");
    println!("╰──────────────────────────────────────────────╯");
    println!("  生成时间      {}", r.generated_at.format("%Y-%m-%d %H:%M:%S UTC"));
    println!("  Chain ID      {}", r.chain_id);
    println!("  区块范围      {} .. {}", r.from_block, r.to_block);
    println!();
    println!("  打赏笔数      {}", r.tip_count);
    println!("  打赏总额      {} WCT", r.total_tipped);
    println!("  独立打赏人    {}", r.unique_tippers);
    println!("  独立创作者    {}", r.unique_creators);
    println!("  质押笔数      {}", r.stake_count);
    println!("  质押总额      {} WCT", r.total_staked);
    println!("  独立质押人    {}", r.unique_stakers);
    println!();
    println!("  TOP 创作者（按累计打赏）");
    for (i, row) in r.top_creators.iter().enumerate() {
        println!(
            "    {:>2}. {:<44} {:>10} WCT  ({} 次)",
            i + 1,
            row.address,
            row.total,
            row.count
        );
    }
    println!();
    println!("  TOP 打赏人");
    for (i, row) in r.top_tippers.iter().enumerate() {
        println!(
            "    {:>2}. {:<44} {:>10} WCT  ({} 次)",
            i + 1,
            row.address,
            row.total,
            row.count
        );
    }
    println!();
}
