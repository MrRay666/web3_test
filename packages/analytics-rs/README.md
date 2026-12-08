# Creator Analytics（Rust）

Web3 Creator Hub 的链上数据分析 CLI。用 **Rust + alloy-rs** 扫描链上事件，产出创作者收入排行、打赏画像和质押概览。

## 为什么有这个模块

链上数据是公开账本，但原始日志对人不可读。索引器（TS）负责把事件投影进业务库供 App 查询；而本模块面向**运营和分析**：临时拉一段区块范围，快速出一份报表，或者导出 JSON 给下游 BI 用。它同时是作品集里展示 Rust 能力的部分。

## 代码结构

| 文件 | 职责 | 亮点 |
|---|---|---|
| `src/types.rs` | 领域模型、wei→ether 格式化 | 全程整数运算，不用浮点 |
| `src/stats.rs` | 纯函数聚合：一次遍历算全部指标 | 不依赖网络，可离线单测 |
| `src/chain.rs` | alloy RPC 分页扫描事件日志 | 分页 + 解码容错 + ABI 签名断言 |
| `src/main.rs` | clap CLI、编排、表格/JSON 输出 | `env` 支持，生产可配环境变量 |

## 运行

需要 Rust toolchain（stable）：

```bash
cd packages/analytics-rs

# 本地链或 Sepolia
cargo run -- \
  --rpc https://rpc.sepolia.org \
  --tipjar 0x你的TipJar地址 \
  --staking 0x你的Staking地址 \
  --from-block 0 \
  --top 10 \
  --json report.json

# 只输出 JSON 到 stdout
cargo run -- --rpc http://127.0.0.1:8545 --tipjar 0x... --staking 0x... --format json
```

也可以用环境变量代替命令行参数：`RPC_URL`、`TIPJAR_ADDRESS`、`STAKING_ADDRESS`。

## 测试

```bash
cargo test        # 单元测试，不需要节点
cargo test --release
```

测试覆盖：金额格式化精度、Top N 排序稳定性（金额相同按地址升序，保证可复现）、多事件聚合、空输入、事件签名与合约 ABI 一致性断言。

## 设计取舍

- **`u128` 存 wei**：和 Solidity 的 `uint256` 语义对齐；展示层才格式化，避免精度问题。
- **聚合层做成纯函数**：输入切片、输出报告，无 IO，单测不需要 mock RPC。
- **分页扫描**：`page_size` 默认 2000 块，防止 RPC 端点单次返回过多而限流。
- **单条日志解码失败只告警跳过**：一条脏数据不会让整份报表失败。
- **ABI 签名断言**：合约 event 结构改了，测试会先失败，强制同步。

## 与索引器的边界

```
链上日志 ──┬─→ 索引器(TS) → PostgreSQL → dApp 查询（实时、结构化）
          └─→ 本工具(Rust) → 终端/JSON（按需、运营分析）
```

两者读同一批事件，但用途不同：索引器追求持续、可恢复；本工具追求一次性、快速出结果。
