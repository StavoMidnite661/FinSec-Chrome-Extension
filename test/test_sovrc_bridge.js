const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SOVRCreditBridgePOS", function () {
  let SOVRCreditBridgePOS;
  let bridgeInstance;
  let owner;
  let user1;

  beforeEach(async function () {
    [owner, user1] = await ethers.getSigners();
    SOVRCreditBridgePOS = await ethers.getContractFactory("SOVRCreditBridgePOS");
    bridgeInstance = await SOVRCreditBridgePOS.deploy(owner.address);
    await bridgeInstance.waitForDeployment();
  });

  it("should allow a user to approve and burn tokens", async function () {
    const burnAmount = 1000;
    await bridgeInstance.transfer(user1.address, burnAmount * 2);

    const initialBalance = await bridgeInstance.balanceOf(user1.address);
    expect(initialBalance).to.equal(burnAmount * 2);

    const retailerId = "test-retailer";
    const metadata = "0x"; // Empty metadata

    await expect(bridgeInstance.connect(user1).approveAndBurn(burnAmount, retailerId, metadata))
      .to.emit(bridgeInstance, "POSPurchase")
      .withArgs(user1.address, burnAmount, retailerId, (val) => val !== "0x0000000000000000000000000000000000000000000000000000000000000000", metadata);


    const finalBalance = await bridgeInstance.balanceOf(user1.address);
    expect(finalBalance).to.equal(burnAmount);
  });
});
