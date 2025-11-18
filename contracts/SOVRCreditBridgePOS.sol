// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

contract SOVRCreditBridgePOS is ERC20, Ownable, Pausable {
    uint256 private constant MAX_SUPPLY = 250000 * 10 ** 18;

    event Minted(address indexed to, uint256 amount, bytes base64Metadata);
    event CreditIssued(address indexed to, uint256 amount, string purpose, bytes base64Metadata);
    event PaymentRouted(string micrLine, uint256 amount, bytes base64Metadata);
    event POSPurchase(address indexed user, uint256 sovrcr1Amount, string retailerId, bytes32 transactionRef, bytes base64Metadata);
    event SettlementConfirmed(bytes32 transactionRef, bool success, bytes base64Metadata);
    event TransferWithNote(address indexed from, address indexed to, uint256 amount, string note, bytes base64Metadata);

    mapping(bytes32 => bool) public isSettlementProcessed;

    constructor(address initialOwner) ERC20("SOVR Credit v1.1 POS", "SOVRCR1") Ownable(initialOwner) {
        _mint(initialOwner, MAX_SUPPLY);
        emit Minted(initialOwner, MAX_SUPPLY, abi.encodePacked("Initial mint of ", MAX_SUPPLY, " SOVRCR1 to system owner."));
        emit CreditIssued(initialOwner, MAX_SUPPLY, "System Owner Initial Credit", abi.encodePacked("Full supply pre-minted to system owner for controlled distribution."));
    }

    function ownerMint(address to, uint256 amount, bytes memory base64Metadata) external onlyOwner {
        require(totalSupply() + amount <= MAX_SUPPLY, "Max supply cap reached");
        _mint(to, amount);
        emit Minted(to, amount, base64Metadata);
        emit CreditIssued(to, amount, "Admin Initiated Credit Issuance", base64Metadata);
    }

    function routeToBankWithMICR(string memory routingNumber, string memory accountNumber, string memory checkNumber, uint256 amount, bytes memory base64Metadata) external onlyOwner whenNotPaused {
        require(balanceOf(msg.sender) >= amount, "Insufficient SOVRCR1 balance for owner to burn");
        _burn(msg.sender, amount);
        string memory micrLine = string(abi.encodePacked(checkNumber, "|", routingNumber, "|", accountNumber));
        emit PaymentRouted(micrLine, amount, base64Metadata);
    }

    function confirmSettlement(bytes32 transactionRef, bool success, bytes memory base64Metadata) external onlyOwner {
        require(!isSettlementProcessed[transactionRef], "Settlement already confirmed for this reference");
        isSettlementProcessed[transactionRef] = success;
        emit SettlementConfirmed(transactionRef, success, base64Metadata);
    }

    function approveAndBurn(uint256 sovrcr1Amount, string memory retailerId, bytes memory base64Metadata) external whenNotPaused {
        require(balanceOf(msg.sender) >= sovrcr1Amount, "Insufficient SOVRCR1 balance");
        _burn(msg.sender, sovrcr1Amount);
        bytes32 transactionRef = keccak256(abi.encodePacked(msg.sender, sovrcr1Amount, retailerId, block.timestamp, block.number, block.difficulty));
        emit POSPurchase(msg.sender, sovrcr1Amount, retailerId, transactionRef, base64Metadata);
    }

    function transferWithNote(address to, uint256 amount, string memory note, bytes memory base64Metadata) public whenNotPaused returns (bool) {
        _transfer(msg.sender, to, amount);
        emit TransferWithNote(msg.sender, to, amount, note, base64Metadata);
        return true;
    }

    function getIsSettlementProcessed(bytes32 transactionRef) external view returns (bool) {
        return isSettlementProcessed[transactionRef];
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }
}
