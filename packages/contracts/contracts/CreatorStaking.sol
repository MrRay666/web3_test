// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./WCM.sol";

/// @title Creator Staking
/// @notice 质押 WCT 铸造会员 NFT；解押归还全部本金并销毁 NFT。
/// @dev 一个地址只对应一枚会员 NFT。重复质押会累加数额但不重复发 NFT；
///      解押会一次性取回全部质押并销毁凭证。所有外部转账路径都受 nonReentrant 保护。
contract CreatorStaking is ReentrancyGuard, Ownable {
    using SafeERC20 for IERC20;

    /// @notice 质押代币（WCT）
    IERC20 public immutable token;
    /// @notice 会员凭证 NFT 合约
    WCM public immutable membership;

    /// @notice 单次质押的最低门槛：100 WCT
    uint256 public constant MIN_STAKE = 100 * 10 ** 18;
    /// @notice 新铸造会员 NFT 的默认元数据 URI
    string public membershipURI = "ipfs://membership-base";

    /// @notice 地址 => 累计质押量（wei）
    mapping(address => uint256) public staked;
    /// @notice 地址 => 持有的会员 NFT tokenId，0 表示尚未铸造
    mapping(address => uint256) public membershipTokenId;

    /// @notice 质押成功时触发
    event Staked(address indexed user, uint256 amount, uint256 tokenId);
    /// @notice 解押成功时触发
    event Unstaked(address indexed user, uint256 amount, uint256 tokenId);
    /// @notice 默认会员元数据 URI 更新时触发
    event MembershipURIUpdated(string uri);

    /// @param tokenAddress 质押代币地址，不能为零地址
    /// @param membershipAddress 会员 NFT 合约地址，不能为零地址
    constructor(IERC20 tokenAddress, WCM membershipAddress) Ownable(msg.sender) {
        require(address(tokenAddress) != address(0), "zero token");
        require(address(membershipAddress) != address(0), "zero membership");
        token = tokenAddress;
        membership = membershipAddress;
    }

    /// @notice 质押代币；首次达标时铸造会员 NFT
    /// @dev 调用方需先 approve 至少 amount。受 nonReentrant 保护。
    /// @param amount 本次质押数量（wei），必须 >= MIN_STAKE
    function stake(uint256 amount) external nonReentrant {
        require(amount >= MIN_STAKE, "below min stake");

        // 先收代币再改账本：遵循 checks-effects-interactions，且 SafeERC20 失败会 revert
        token.safeTransferFrom(msg.sender, address(this), amount);
        staked[msg.sender] += amount;

        uint256 tokenId = membershipTokenId[msg.sender];
        if (tokenId == 0) {
            tokenId = membership.mintMembership(msg.sender, membershipURI);
            membershipTokenId[msg.sender] = tokenId;
        }
        emit Staked(msg.sender, amount, tokenId);
    }

    /// @notice 解押全部质押并销毁会员 NFT
    /// @dev 受 nonReentrant 保护；先清零账本和销毁凭证，最后转出代币。
    function unstake() external nonReentrant {
        uint256 amount = staked[msg.sender];
        require(amount > 0, "nothing staked");
        staked[msg.sender] = 0;

        uint256 tokenId = membershipTokenId[msg.sender];
        if (tokenId != 0) {
            membership.burn(tokenId);
            membershipTokenId[msg.sender] = 0;
        }

        token.safeTransfer(msg.sender, amount);
        emit Unstaked(msg.sender, amount, tokenId);
    }

    /// @notice 更新新铸造 NFT 使用的默认元数据 URI
    /// @dev 只影响后续新铸造，不改变已铸造 NFT 的 tokenURI。
    /// @param uri 新的 IPFS / HTTP 元数据地址，不能为空
    function setMembershipURI(string calldata uri) external onlyOwner {
        require(bytes(uri).length > 0, "empty URI");
        membershipURI = uri;
        emit MembershipURIUpdated(uri);
    }
}
