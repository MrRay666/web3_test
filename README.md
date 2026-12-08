<div align="center">

# Web3 Creator Hub

**从 0 到 1 的全栈链上创作激励平台 · 作品集项目**

创作者发布内容，读者用代币打赏，质押代币铸造会员 NFT。  
链上负责资产与规则，链下负责体验与数据——一套覆盖 **Solidity / Rust / TypeScript** 的生产级脚手架。

![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636?style=flat-square)

![Rust](https://img.shields.io/badge/Rust-2021-dea584?style=flat-square)

![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6?style=flat-square)



![Hardhat](https://img.shields.io/badge/Hardhat-2.22-yellow?style=flat-square)

![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)

[作品集展示页](./portfolio/index.html) · [架构设计](./docs/01-架构.md) · [开发指南](./docs/02-开发指南.md) · [作品集讲述稿](./docs/08-作品集讲述稿.md)

</div>

---

## 为什么做这个项目

大多数 Web3 教程只教你写一份合约，或者只做一个前端页面。但真实的产品要回答一连串工程问题：链上链下如何分工？链上事件怎么变成可查询的数据？如何保证资产规则不被绕过？金额如何避免精度误差？

这个项目把这些环节完整串起来，并且每一层都用了合适的语言：

| 层     | 语言 / 技术                       | 为什么选它              |
| ----- | ----------------------------- | ------------------ |
| 链上合约  | Solidity + OpenZeppelin       | 资产规则必须公开可验证、不可篡改   |
| 链上分析  | Rust + alloy-rs               | 类型安全、整数精度、适合数据密集任务 |
| 应用与接口 | TypeScript（Next.js / Fastify） | 从 ABI 到 UI 一条类型链打通 |

## 一眼看懂架构

```
   钱包签名 ──→ 后端 API ──→ 合约写链 ──→ 事件日志
      │            │            │            │
     SIWE       用户/内容      资产规则    索引器(Rust/TS)
      │            │            │            │
      └────────────┴────────────┴────────────┘
                       ↓
                   PostgreSQL → 前端展示
```

Web3 项目的「端」不是只有前后端，实际是五层：

| 层       | 职责              | 目录                                           |
| ------- | --------------- | -------------------------------------------- |
| 链端      | 资产、质押、凭证、打赏规则   | `packages/contracts`                         |
| 前端 dApp | 钱包连接、签名、读链、提交交易 | `packages/frontend`                          |
| 后端 API  | 用户、内容、权限、聚合查询   | `packages/backend`                           |
| 索引器     | 链上事件投影进数据库      | `packages/indexer` + `packages/analytics-rs` |
| 运维管理    | 容器、监控、CI、管理后台   | `docker-compose.yml`、`.github/workflows`     |

## 核心功能

- **SIWE 签名登录**：钱包签名换 JWT，服务端不存密码
- **创作者内容**：发布、列表、详情、删除（仅作者）
- **链上打赏**：ERC20 打赏，事件上链后由索引器同步
- **质押铸造 NFT**：质押满 100 WCT 铸造会员凭证，解押自动销毁
- **Rust 链上分析**：分页扫描事件，输出 Top 创作者排行与打赏画像
- **管理后台**：用户、内容、打赏、质押、索引区块状态概览
- **完整文档**：架构、开发、合约、API、部署、合规、FAQ、作品集讲述稿

## 快速开始

```bash
# 1. 安装依赖并初始化（pnpm 9+，也可用 corepack）
corepack enable
./scripts/setup.sh

# 2. 终端 A：本地链
pnpm --filter @hy4/contracts node

# 3. 终端 B：部署合约，把输出地址回填到各 .env
pnpm --filter @hy4/contracts exec hardhat run scripts/deploy.ts --network localhost

# 4. 终端 C/D/E
pnpm backend:dev
pnpm frontend:dev
pnpm indexer:dev
```

打开 `http://localhost:3000`。完整步骤见 [开发指南](./docs/02-开发指南.md)。

## 测试

```bash
pnpm contracts:test     # Solidity 单元测试 + 安全不变量测试
pnpm test               # 全 workspace 测试
pnpm analytics:test     # Rust 聚合逻辑单测（需 Rust toolchain）
```

合约测试覆盖：权限控制、零地址守卫、供应量上限、重复质押、解押销毁、事件参数、超长留言、自我打赏拦截。  
Rust 测试覆盖：wei 精度格式化、Top N 稳定排序、多事件聚合、空输入、事件签名与 ABI 一致性。

## 作品集亮点

这份代码库的设计取舍，每一项都能在面试里讲清楚：

1. **金额全程整数**：合约用 `uint256 wei`，Rust 用 `u128 wei`，只有展示层才格式化，杜绝浮点误差。
2. **聚合层是纯函数**：Rust 的统计模块不碰网络，单测不需要 mock RPC。
3. **索引器与分析器分离**：同一个事件源，索引器做持续投影，Rust 工具做按需分析。
4. **权限最小化**：合约只有 owner/minter 两个角色，NFT 只有质押合约能铸造。
5. **可复现输出**：Top N 排序用金额 + 地址双关键字，相同金额时结果稳定。

怎么讲这个项目，见 [作品集讲述稿](./docs/08-作品集讲述稿.md)。

## 目录结构

```
hy4-web3/
├─ packages/
│  ├─ contracts/       # Solidity 合约、部署脚本、测试
│  ├─ backend/         # Fastify API、SIWE、Prisma、索引逻辑
│  ├─ frontend/        # Next.js dApp（深色主题）
│  ├─ indexer/         # 链上事件 → 数据库
│  └─ analytics-rs/    # Rust + alloy 链上分析 CLI
├─ portfolio/          # 单文件作品集展示页（可发 GitHub Pages）
├─ docs/               # 8 份工程文档
├─ scripts/            # 初始化脚本
└─ docker-compose.yml
```

## 文档索引

| 文档                               | 内容              |
| -------------------------------- | --------------- |
| [01-架构](./docs/01-架构.md)         | 分层设计、数据流、信任边界   |
| [02-开发指南](./docs/02-开发指南.md)     | 环境搭建、启动顺序、常见错误  |
| [03-合约文档](./docs/03-合约文档.md)     | 四个合约的接口与设计      |
| [04-API文档](./docs/04-API文档.md)   | REST 接口清单与示例    |
| [05-部署运维](./docs/05-部署运维.md)     | 测试网部署、监控、备份     |
| [06-合规与风险](./docs/06-合规与风险.md)   | 监管边界、安全清单       |
| [07-常见问题](./docs/07-常见问题.md)     | 排错与概念答疑         |
| [08-作品集讲述稿](./docs/08-作品集讲述稿.md) | 如何在面试/接单时介绍这个项目 |

## 合规提示

本项目仅用于**技术开发学习**。中国大陆 2021 年通知禁止虚拟货币相关业务活动，请勿面向境内用户提供交易、兑换或代币融资服务。部署到公网前请完成合约审计、合规确认和多签密钥管理。详见 [合规与风险](./docs/06-合规与风险.md)。
