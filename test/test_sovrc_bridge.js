const SOVRCreditBridgePOS = artifacts.require("SOVRCreditBridgePOS");

contract("SOVRCreditBridgePOS", accounts => {
    let bridgeInstance;
    const owner = accounts[0];
    const user1 = accounts[1];

    beforeEach(async () => {
        bridgeInstance = await SOVRCreditBridgePOS.new(owner);
    });

    it("should allow a user to approve and burn tokens", async () => {
        const burnAmount = 1000;
        await bridgeInstance.transfer(user1, burnAmount * 2);

        const initialBalance = await bridgeInstance.balanceOf(user1);
        assert.equal(initialBalance.toNumber(), burnAmount * 2, "Initial balance is incorrect");

        const retailerId = "test-retailer";
        const metadata = "0x"; // Empty metadata

        const tx = await bridgeInstance.approveAndBurn(burnAmount, retailerId, metadata, { from: user1 });

        const finalBalance = await bridgeInstance.balanceOf(user1);
        assert.equal(finalBalance.toNumber(), burnAmount, "Burn amount is incorrect");

        const posPurchaseEvent = tx.logs.find(log => log.event === "POSPurchase");
        assert.exists(posPurchaseEvent, "POSPurchase event not emitted");
        assert.equal(posPurchaseEvent.args.user, user1, "Incorrect user in event");
    });
});
