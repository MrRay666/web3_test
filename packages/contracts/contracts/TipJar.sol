// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @title TipJar
/// @notice 读者用 WCT 打赏创作者。打赏直接点对点转账，合约本身不托管资金。
/// @dev 每次打赏 emit Tipped 事件，由链下索引器写入数据库供 App 查询。
///      合约不保存可提现余额，因此没有资金被锁死的风险。
contract TipJar {
    using SafeERC20 for IERC20;

    /// @notice 打赏使用的 ERC20 代币（WCT）
    IERC20 public immutable token;

    /// @notice 累计打赏笔数，同时作为每笔打赏的自增 ID
    uint256 public tipCount;

    /// @notice 单条留言的最大字节数，防止超长 calldata 抬高区块体积
    uint256 public constant MAX_MESSAGE_LENGTH = 280;

    struct TipRecord {
        address from;
        address to;
        uint256 amount;
        string message;
        uint256 timestamp;
    }

    /// @notice 打赏 ID => 打赏记录
    mapping(uint256 => TipRecord) public tips;

    /// @notice 打赏发生时触发
    /// @param id 自增打赏 ID
    /// @param from 打赏人
    /// @param to 收款创作者
    /// @param amount 打赏金额（wei）
    /// @param message 留言
    event Tipped(uint256 indexed id, address indexed from, address indexed to, uint256 amount, string message);

    /// @param tokenAddress 打赏使用的 ERC20 地址，不能为零地址
    constructor(IERC20 tokenAddress) {
        require(address(tokenAddress) != address(0), "zero token");
        token = tokenAddress;
    }

    /// @notice 打赏创作者
    /// @dev 调用方需先对本合约 approve 至少 amount。
    ///      拒绝零地址、零金额、自我打赏（防刷量）与超长留言。
    /// @param to 收款创作者，不能为零地址或调用方自己
    /// @param amount 打赏金额（wei），必须大于 0
    /// @param message 附言，最长 280 字节
    function tip(address to, uint256 amount, string calldata message) external {
        require(to != address(0), "zero address");
        require(to != msg.sender, "self tip");
        require(amount > 0, "zero amount");
        require(bytes(message).length <= MAX_MESSAGE_LENGTH, "message too long");

        // 先转账再记账：ERC20 转账失败会 revert，避免记下一笔不存在的打赏
        token.safeTransferFrom(msg.sender, to, amount);

        uint256 id = ++tipCount;
        tips[id] = TipRecord(msg.sender, to, amount, message, block.timestamp);
        emit Tipped(id, msg.sender, to, amount, message);
    }

    /// @notice 按 ID 读取打赏记录
    /// @param id 打赏 ID，必须小于 tipCount
    /// @return from 打赏人
    /// @return to 收款人
    /// @return amount 金额（wei）
    /// @return message 留言
    /// @return timestamp 区块时间戳
    function getTip(uint256 id) external view returns (
        address from,
        address to,
        uint256 amount,
        string memory message,
        uint256 timestamp
    ) {
        TipRecord storage rec = tips[id];
        return (rec.from, rec.to, rec.amount, rec.message, rec.timestamp);
    }
}
