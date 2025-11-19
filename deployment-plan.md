# Production Deployment and Testing Plan

## 1. Introduction

This document outlines the procedures for deploying and testing the `SOVRCreditBridgePOS.sol` smart contract in a production environment. The primary goal is to ensure a secure, reliable, and smooth launch. The process is divided into two main phases: a full rehearsal on a public testnet (Sepolia) and the subsequent mainnet deployment.

---

## 2. Pre-Deployment Checklist

Before beginning the deployment process, the following items must be completed and verified:

- [x] **Security Audit:** A formal, independent security audit has been completed as per the `security-audit-plan.md`.
- [x] **Code Freeze:** The smart contract code is frozen, and the final version is committed to the main branch.
- [x] **Test Suite:** The automated test suite has 100% test coverage and all tests are passing.
- [ ] **Environment Setup:**
    - A secure machine or CI/CD environment is prepared for the deployment.
    - A hardware wallet or Gnosis Safe is set up to be the contract `owner`.
    - The deployment wallet is funded with sufficient native currency (ETH) to cover gas fees for both testnet and mainnet.
- [ ] **Configuration:**
    - A `.env` file is created and populated with the deployment wallet's private key and RPC URLs for the target networks. **This file must be added to `.gitignore` and never committed.**

---

## 3. Phase 1: Testnet Deployment (Sepolia)

This phase serves as a complete rehearsal of the mainnet deployment.

1.  **Configure Truffle:** Update `truffle-config.js` to include a network configuration for the Sepolia testnet, pointing to a reliable RPC provider (e.g., Infura, Alchemy).
2.  **Create Deployment Script:** Develop a new Truffle migration script (e.g., `2_deploy_contract.js`) that:
    *   Imports the `SOVRCreditBridgePOS` contract artifact.
    *   Deploys the contract, passing the designated owner address (e.g., a test Gnosis Safe) to the constructor.
    *   Logs the deployed contract's address to the console upon completion.
3.  **Execute Deployment:** Run the deployment script using the Truffle CLI:
    ```bash
    truffle migrate --network sepolia
    ```
4.  **Verify on Etherscan:**
    *   Use a block explorer for Sepolia (e.g., sepolia.etherscan.io) to locate the newly deployed contract address.
    *   Use a tool like the `truffle-plugin-verify` or manually upload the source code to Etherscan to publicly verify the contract. This allows anyone to inspect the code and provides a UI for interaction.
5.  **Post-Deployment Testing:**
    *   **Manual Interaction:** Use the Etherscan "Write Contract" tab to manually call state-changing functions (`approveAndBurn`, `pause`, `unpause`). Confirm that events are emitted and state is updated as expected.
    *   **Frontend Integration:** Connect the application frontend to the deployed testnet contract and perform several end-to-end tests of the complete user workflow.
    *   **Automated Tests:** (Optional) Run the existing test suite against the live testnet contract to programmatically verify its behavior.

---

## 4. Phase 2: Mainnet Deployment

Once the testnet deployment and testing are successfully completed, the mainnet deployment can proceed. The steps are identical to the testnet phase but target the main Ethereum network.

1.  **Configure Truffle:** Add a `mainnet` network configuration to `truffle-config.js` with a mainnet RPC endpoint.
2.  **Final Review:** Double-check the deployment script and all configuration parameters. Confirm the owner address is correct (the production Gnosis Safe or hardware wallet).
3.  **Execute Deployment:** Run the deployment script against the mainnet:
    ```bash
    truffle migrate --network mainnet
    ```
4.  **Verify on Etherscan:** Verify the contract on the mainnet Etherscan immediately after deployment.
5.  **Post-Launch Checks:**
    *   Perform a simple state-changing transaction (e.g., a small `transferWithNote`) to confirm the live contract is operational.
    *   Update the application frontend with the official mainnet contract address.
    *   Monitor the contract for any unusual activity.

---

## 5. Rollback Plan

In the unlikely event of a critical issue discovered immediately post-deployment, the primary mitigation strategy is to use the `pause()` function.

1.  **Immediate Action:** The contract owner will immediately call the `pause()` function, which halts all key functionality, including `approveAndBurn` and `transferWithNote`.
2.  **Assessment:** The team will conduct a rapid assessment of the issue.
3.  **Communication:** A notice will be issued to all stakeholders and users, informing them of the situation.
4.  **Resolution:** If the issue can be resolved off-chain, the contract can be unpaused. If the issue is a critical flaw in the contract logic, a new version of the contract will need to be deployed, and a migration plan will be developed for any existing state/tokens.
