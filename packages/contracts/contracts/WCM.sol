// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title Web3 Creator Membership
/// @notice 质押达到门槛后铸造的会员凭证 NFT（ERC721）。
/// @dev 只有 `minter`（部署后由 owner 设置为 CreatorStaking）能铸造。
///      销毁允许 NFT 持有者本人或 minter 调用——解押时由质押合约销毁凭证。
contract WCM is ERC721URIStorage, Ownable {
    uint256 private _nextTokenId = 1;

    /// @notice 唯一有权铸造会员 NFT 的地址（质押合约）
    address public minter;

    /// @notice minter 地址变更时触发
    event MinterUpdated(address indexed previousMinter, address indexed newMinter);

    constructor() ERC721("Web3 Creator Membership", "WCM") Ownable(msg.sender) {}

    /// @notice 设置铸造者地址
    /// @param newMinter 新的质押合约地址，不能为零地址
    function setMinter(address newMinter) external onlyOwner {
        require(newMinter != address(0), "zero address");
        emit MinterUpdated(minter, newMinter);
        minter = newMinter;
    }

    /// @notice 铸造会员 NFT，仅 minter 可调用
    /// @param to 接收者，不能为零地址
    /// @param uri 元数据 URI
    /// @return 新铸造的 tokenId，从 1 开始自增
    function mintMembership(address to, string memory uri) external returns (uint256) {
        require(msg.sender == minter, "not minter");
        require(to != address(0), "zero address");
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
        return tokenId;
    }

    /// @notice 销毁会员 NFT，仅持有者本人或 minter 可调用
    /// @param tokenId 要销毁的 tokenId
    function burn(uint256 tokenId) external {
        require(ownerOf(tokenId) == msg.sender || msg.sender == minter, "not allowed");
        _burn(tokenId);
    }
}
