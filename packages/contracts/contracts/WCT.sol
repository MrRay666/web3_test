// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title Web3 Creator Token
/// @notice 平台激励代币，用于打赏与质押。
contract WCT is ERC20, ERC20Permit, Ownable {
    uint256 public constant MAX_SUPPLY = 1_000_000 * 10 ** 18;

    constructor() ERC20("Web3 Creator Token", "WCT") ERC20Permit("WCT") Ownable(msg.sender) {
        _mint(msg.sender, 100_000 * 10 ** 18);
    }

    /// @notice 测试/运营用 faucet，每次 1000 WCT，受总量上限约束。
    function faucet(address to) external onlyOwner {
        require(to != address(0), "zero address");
        uint256 amount = 1_000 * 10 ** 18;
        require(totalSupply() + amount <= MAX_SUPPLY, "cap exceeded");
        _mint(to, amount);
    }
}
