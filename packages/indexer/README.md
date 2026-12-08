# Indexer

索引器与后端共享同一份代码逻辑：`../backend/src/indexer/*`。

职责：
- 每 3 秒轮询链上最新区块
- 增量扫描 TipJar 的 `Tipped`、CreatorStaking 的 `Staked/Unstaked` 事件
- 用 `eventId` 去重后写入 PostgreSQL
- 在 `Cursor` 表中记录最后同步区块

运行：

```bash
pnpm indexer:dev
```

生产环境建议把它作为独立进程/容器运行，与 API 服务解耦；数据库指向同一个 PostgreSQL 实例即可。
