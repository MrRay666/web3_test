// 占位模块：@coinbase/cdp-sdk 在运行时按需引用 @x402/evm/upto/client，
// 但本项目不使用 x402 支付，且该可选包未安装。用空实现避免打包失败。
export const createX402Client = () => {
  throw new Error('x402 payments are not enabled in this project')
}
export default createX402Client
