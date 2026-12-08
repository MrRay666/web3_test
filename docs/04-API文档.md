# API 文档

Base URL：`http://localhost:4000`

## 鉴权

1. `GET /auth/nonce?address=0x...` 获取 SIWE 消息
2. 钱包签名该消息
3. `POST /auth/verify` 提交 `{message, signature}`
4. 返回 `{token, user}`，后续请求带 `Authorization: Bearer <token>`

## 端点

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/health` | 否 | 健康检查 |
| GET | `/auth/nonce?address=` | 否 | 获取签名消息 |
| POST | `/auth/verify` | 否 | 验签并登录 |
| GET | `/users/me` | 是 | 当前用户 |
| GET | `/posts?page=1&limit=20` | 否 | 内容列表 |
| GET | `/posts/:id` | 否 | 内容详情 |
| POST | `/posts` | 是 | 创建内容 `{title, content}` |
| DELETE | `/posts/:id` | 是 | 删除自己的内容 |
| GET | `/tips?address=` | 否 | 打赏记录 |
| GET | `/tips/stats` | 否 | 打赏统计 |
| GET | `/stakes/:address` | 否 | 质押记录 |
| GET | `/stakes/stats` | 否 | 质押统计 |
| GET | `/admin/overview` | 管理员 | 运营概览 |

## curl 示例

```bash
# 健康检查
curl http://localhost:4000/health

# 获取签名消息
curl "http://localhost:4000/auth/nonce?address=0x1111111111111111111111111111111111111111"

# 创建内容（需先登录拿 token）
curl -X POST http://localhost:4000/posts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"title":"Hello","content":"Web3 Creator Hub"}'

# 查询打赏记录
curl http://localhost:4000/tips
```

## 错误码

| 状态码 | 含义 |
|---|---|
| 400 | 参数错误 / nonce 过期 |
| 401 | 未登录或签名无效 |
| 403 | 无权限（非作者或非管理员） |
| 404 | 资源不存在 |
| 500 | 服务端错误 |

## 分页

`/posts` 支持 `page`、`limit`（最大 50），返回 `{items, total, page, limit}`。
