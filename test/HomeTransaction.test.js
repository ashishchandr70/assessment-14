const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("HomeTransaction", function () {
  const addressInfo = {
    street: "123 Main St",
    zip: "12345",
    city: "Testville"
  };

  it("finalizes after buyer pays remaining balance", async function () {
    const [realtor, seller, buyer] = await ethers.getSigners();
    const price = ethers.utils.parseEther("10");
    const realtorFee = ethers.utils.parseEther("0.5");
    const deposit = price.mul(10).div(100);

    const HomeTransaction = await ethers.getContractFactory("HomeTransaction", realtor);
    const contract = await HomeTransaction.deploy(
      addressInfo.street,
      addressInfo.zip,
      addressInfo.city,
      realtorFee,
      price,
      realtor.address,
      seller.address,
      buyer.address
    );

    await contract.connect(seller).sellerSignContract();
    await contract.connect(buyer).buyerSignContractAndPayDeposit({ value: deposit });
    await contract.connect(realtor).realtorReviewedClosingConditions(true);

    await contract
      .connect(buyer)
      .buyerFinalizeTransaction({ value: price.sub(deposit) });

    const state = await contract.contractState();
    expect(state).to.equal(4);
  });

  it("allows buyer withdrawal only before deadline", async function () {
    const [realtor, seller, buyer] = await ethers.getSigners();
    const price = ethers.utils.parseEther("5");
    const realtorFee = ethers.utils.parseEther("0.2");
    const deposit = price.mul(10).div(100);

    const HomeTransaction = await ethers.getContractFactory("HomeTransaction", realtor);
    const contract = await HomeTransaction.deploy(
      addressInfo.street,
      addressInfo.zip,
      addressInfo.city,
      realtorFee,
      price,
      realtor.address,
      seller.address,
      buyer.address
    );

    await contract.connect(seller).sellerSignContract();
    await contract.connect(buyer).buyerSignContractAndPayDeposit({ value: deposit });
    await contract.connect(realtor).realtorReviewedClosingConditions(true);

    await expect(contract.connect(seller).anyWithdrawFromTransaction()).to.be.revertedWith(
      "Only buyer can withdraw before transaction deadline"
    );

    await contract.connect(buyer).anyWithdrawFromTransaction();
    const state = await contract.contractState();
    expect(state).to.equal(5);

    await expect(contract.connect(buyer).anyWithdrawFromTransaction()).to.be.revertedWith(
      "Wrong contract state"
    );
  });

  it("prevents buyer withdrawal after deadline", async function () {
    const [realtor, seller, buyer] = await ethers.getSigners();
    const price = ethers.utils.parseEther("5");
    const realtorFee = ethers.utils.parseEther("0.2");
    const deposit = price.mul(10).div(100);

    const HomeTransaction = await ethers.getContractFactory("HomeTransaction", realtor);
    const contract = await HomeTransaction.deploy(
      addressInfo.street,
      addressInfo.zip,
      addressInfo.city,
      realtorFee,
      price,
      realtor.address,
      seller.address,
      buyer.address
    );

    await contract.connect(seller).sellerSignContract();
    await contract.connect(buyer).buyerSignContractAndPayDeposit({ value: deposit });
    await contract.connect(realtor).realtorReviewedClosingConditions(true);

    await ethers.provider.send("evm_increaseTime", [5 * 60 + 1]);
    await ethers.provider.send("evm_mine", []);

    await expect(contract.connect(buyer).anyWithdrawFromTransaction()).to.be.revertedWith(
      "Only buyer can withdraw before transaction deadline"
    );
  });

  it("rejects realtor fee above minimum deposit", async function () {
    const [realtor, seller, buyer] = await ethers.getSigners();
    const price = ethers.utils.parseEther("10");
    const realtorFee = ethers.utils.parseEther("2");

    const HomeTransaction = await ethers.getContractFactory("HomeTransaction", realtor);
    await expect(
      HomeTransaction.deploy(
        addressInfo.street,
        addressInfo.zip,
        addressInfo.city,
        realtorFee,
        price,
        realtor.address,
        seller.address,
        buyer.address
      )
    ).to.be.revertedWith("Realtor fee is equal to, or exceeds, minimum deposit");
  });
});
