import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";

describe("Escrow", function () {
  async function deployEscrowFixture() {
    const [client, freelancer, arbitrator, other] = await ethers.getSigners();

    const Escrow = await ethers.getContractFactory("Escrow");
    const escrow = await Escrow.deploy();

    const milestoneAmounts = [
      ethers.parseEther("1"),
      ethers.parseEther("2"),
      ethers.parseEther("1"),
    ];
    const milestoneDeadlines = [0, 0, 0];
    const milestoneDescriptions = ["Design", "Development", "Testing"];

    await escrow.initialize(
      client.address,
      freelancer.address,
      arbitrator.address,
      milestoneAmounts,
      milestoneDeadlines,
      milestoneDescriptions
    );

    const totalAmount = milestoneAmounts.reduce((a, b) => a + b, 0n);

    return {
      escrow,
      client,
      freelancer,
      arbitrator,
      other,
      milestoneAmounts,
      totalAmount,
    };
  }

  async function fundedEscrowFixture() {
    const fixture = await loadFixture(deployEscrowFixture);
    await fixture.escrow
      .connect(fixture.client)
      .deposit({ value: fixture.totalAmount });
    return fixture;
  }

  async function activeEscrowFixture() {
    const fixture = await loadFixture(fundedEscrowFixture);
    await fixture.escrow.connect(fixture.freelancer).accept();
    return fixture;
  }

  describe("Initialization", function () {
    it("Should set correct parties", async function () {
      const { escrow, client, freelancer, arbitrator } =
        await loadFixture(deployEscrowFixture);
      const deal = await escrow.getDeal();

      expect(deal.client).to.equal(client.address);
      expect(deal.freelancer).to.equal(freelancer.address);
      expect(deal.arbitrator).to.equal(arbitrator.address);
    });

    it("Should set correct total amount", async function () {
      const { escrow, totalAmount } = await loadFixture(deployEscrowFixture);
      const deal = await escrow.getDeal();
      expect(deal.totalAmount).to.equal(totalAmount);
    });

    it("Should set correct milestone count", async function () {
      const { escrow, milestoneAmounts } =
        await loadFixture(deployEscrowFixture);
      expect(await escrow.getMilestoneCount()).to.equal(milestoneAmounts.length);
    });

    it("Should have CREATED status", async function () {
      const { escrow } = await loadFixture(deployEscrowFixture);
      const deal = await escrow.getDeal();
      expect(deal.status).to.equal(0);
    });

    it("Should reject re-initialization", async function () {
      const { escrow, client, freelancer, arbitrator } =
        await loadFixture(deployEscrowFixture);
      await expect(
        escrow.initialize(
          client.address,
          freelancer.address,
          arbitrator.address,
          [1],
          [0],
          ["x"]
        )
      ).to.be.revertedWith("Already initialized");
    });

    it("Should reject zero addresses", async function () {
      const Escrow = await ethers.getContractFactory("Escrow");
      const escrow = await Escrow.deploy();
      const [_, freelancer, arbitrator] = await ethers.getSigners();

      await expect(
        escrow.initialize(
          ethers.ZeroAddress,
          freelancer.address,
          arbitrator.address,
          [1],
          [0],
          ["x"]
        )
      ).to.be.revertedWith("Invalid addresses");
    });

    it("Should reject client as freelancer", async function () {
      const Escrow = await ethers.getContractFactory("Escrow");
      const escrow = await Escrow.deploy();
      const [client, _, arbitrator] = await ethers.getSigners();

      await expect(
        escrow.initialize(
          client.address,
          client.address,
          arbitrator.address,
          [1],
          [0],
          ["x"]
        )
      ).to.be.revertedWith("Client cannot be freelancer");
    });

    it("Should reject empty milestones", async function () {
      const Escrow = await ethers.getContractFactory("Escrow");
      const escrow = await Escrow.deploy();
      const [client, freelancer, arbitrator] = await ethers.getSigners();

      await expect(
        escrow.initialize(
          client.address,
          freelancer.address,
          arbitrator.address,
          [],
          [],
          []
        )
      ).to.be.revertedWith("No milestones");
    });

    it("Should reject zero milestone amount", async function () {
      const Escrow = await ethers.getContractFactory("Escrow");
      const escrow = await Escrow.deploy();
      const [client, freelancer, arbitrator] = await ethers.getSigners();

      await expect(
        escrow.initialize(
          client.address,
          freelancer.address,
          arbitrator.address,
          [0],
          [0],
          ["x"]
        )
      ).to.be.revertedWith("Zero milestone amount");
    });
  });

  describe("Deposit", function () {
    it("Should accept correct deposit amount", async function () {
      const { escrow, client, totalAmount } =
        await loadFixture(deployEscrowFixture);

      await expect(escrow.connect(client).deposit({ value: totalAmount }))
        .to.emit(escrow, "DealFunded")
        .withArgs(client.address, totalAmount);

      expect(await escrow.getBalance()).to.equal(totalAmount);
    });

    it("Should update status to FUNDED", async function () {
      const { escrow, client, totalAmount } =
        await loadFixture(deployEscrowFixture);

      await escrow.connect(client).deposit({ value: totalAmount });
      const deal = await escrow.getDeal();
      expect(deal.status).to.equal(1);
    });

    it("Should reject incorrect deposit amount", async function () {
      const { escrow, client } = await loadFixture(deployEscrowFixture);
      await expect(
        escrow.connect(client).deposit({ value: ethers.parseEther("0.5") })
      ).to.be.revertedWith("Incorrect deposit amount");
    });

    it("Should reject deposit from non-client", async function () {
      const { escrow, freelancer, totalAmount } =
        await loadFixture(deployEscrowFixture);
      await expect(
        escrow.connect(freelancer).deposit({ value: totalAmount })
      ).to.be.revertedWith("Not client");
    });

    it("Should reject deposit when already funded", async function () {
      const { escrow, client, totalAmount } =
        await loadFixture(fundedEscrowFixture);
      await expect(
        escrow.connect(client).deposit({ value: totalAmount })
      ).to.be.revertedWith("Invalid deal status");
    });
  });

  describe("Accept", function () {
    it("Should allow freelancer to accept", async function () {
      const { escrow, freelancer } = await loadFixture(fundedEscrowFixture);

      await expect(escrow.connect(freelancer).accept())
        .to.emit(escrow, "DealAccepted")
        .withArgs(freelancer.address, (v: bigint) => v > 0n);
    });

    it("Should update status to ACTIVE", async function () {
      const { escrow, freelancer } = await loadFixture(fundedEscrowFixture);
      await escrow.connect(freelancer).accept();
      const deal = await escrow.getDeal();
      expect(deal.status).to.equal(2);
    });

    it("Should reject accept from non-freelancer", async function () {
      const { escrow, client } = await loadFixture(fundedEscrowFixture);
      await expect(escrow.connect(client).accept()).to.be.revertedWith(
        "Not freelancer"
      );
    });

    it("Should reject accept when not funded", async function () {
      const { escrow, freelancer } = await loadFixture(deployEscrowFixture);
      await expect(escrow.connect(freelancer).accept()).to.be.revertedWith(
        "Invalid deal status"
      );
    });
  });

  describe("Cancel", function () {
    it("Should allow client to cancel before funding", async function () {
      const { escrow, client } = await loadFixture(deployEscrowFixture);

      await expect(escrow.connect(client).cancel())
        .to.emit(escrow, "DealCancelled")
        .withArgs(client.address, 0);

      const deal = await escrow.getDeal();
      expect(deal.status).to.equal(5);
    });

    it("Should refund on cancel after funding", async function () {
      const { escrow, client, totalAmount } =
        await loadFixture(fundedEscrowFixture);

      const balanceBefore = await ethers.provider.getBalance(client.address);
      const tx = await escrow.connect(client).cancel();
      const receipt = await tx.wait();
      const gasCost = receipt!.gasUsed * receipt!.gasPrice;
      const balanceAfter = await ethers.provider.getBalance(client.address);

      expect(balanceAfter + gasCost - balanceBefore).to.equal(totalAmount);
    });

    it("Should reject cancel from non-client", async function () {
      const { escrow, freelancer } = await loadFixture(fundedEscrowFixture);
      await expect(escrow.connect(freelancer).cancel()).to.be.revertedWith(
        "Not client"
      );
    });

    it("Should reject cancel when active", async function () {
      const { escrow, client } = await loadFixture(activeEscrowFixture);
      await expect(escrow.connect(client).cancel()).to.be.revertedWith(
        "Cannot cancel active deal"
      );
    });
  });

  describe("Submit Milestone", function () {
    it("Should allow freelancer to submit milestone", async function () {
      const { escrow, freelancer } = await loadFixture(activeEscrowFixture);

      await expect(escrow.connect(freelancer).submitMilestone(0))
        .to.emit(escrow, "MilestoneSubmitted")
        .withArgs(0, (v: bigint) => v > 0n);

      const milestone = await escrow.getMilestone(0);
      expect(milestone.status).to.equal(1);
    });

    it("Should reject submit from non-freelancer", async function () {
      const { escrow, client } = await loadFixture(activeEscrowFixture);
      await expect(
        escrow.connect(client).submitMilestone(0)
      ).to.be.revertedWith("Not freelancer");
    });

    it("Should reject invalid milestone index", async function () {
      const { escrow, freelancer } = await loadFixture(activeEscrowFixture);
      await expect(
        escrow.connect(freelancer).submitMilestone(99)
      ).to.be.revertedWith("Invalid milestone");
    });

    it("Should reject submit on already submitted", async function () {
      const { escrow, freelancer } = await loadFixture(activeEscrowFixture);
      await escrow.connect(freelancer).submitMilestone(0);
      await expect(
        escrow.connect(freelancer).submitMilestone(0)
      ).to.be.revertedWith("Invalid milestone status");
    });
  });

  describe("Approve Milestone", function () {
    it("Should release payment on approval", async function () {
      const { escrow, client, freelancer, milestoneAmounts } =
        await loadFixture(activeEscrowFixture);

      await escrow.connect(freelancer).submitMilestone(0);

      const balanceBefore = await ethers.provider.getBalance(freelancer.address);
      await escrow.connect(client).approveMilestone(0);
      const balanceAfter = await ethers.provider.getBalance(freelancer.address);

      expect(balanceAfter - balanceBefore).to.equal(milestoneAmounts[0]);
    });

    it("Should emit MilestoneApproved event", async function () {
      const { escrow, client, freelancer, milestoneAmounts } =
        await loadFixture(activeEscrowFixture);

      await escrow.connect(freelancer).submitMilestone(0);

      await expect(escrow.connect(client).approveMilestone(0))
        .to.emit(escrow, "MilestoneApproved")
        .withArgs(0, milestoneAmounts[0]);
    });

    it("Should reject approval from non-client", async function () {
      const { escrow, freelancer } = await loadFixture(activeEscrowFixture);
      await escrow.connect(freelancer).submitMilestone(0);
      await expect(
        escrow.connect(freelancer).approveMilestone(0)
      ).to.be.revertedWith("Not client");
    });

    it("Should reject approval on non-submitted", async function () {
      const { escrow, client } = await loadFixture(activeEscrowFixture);
      await expect(
        escrow.connect(client).approveMilestone(0)
      ).to.be.revertedWith("Not submitted");
    });
  });

  describe("Dispute", function () {
    it("Should allow client to dispute submitted milestone", async function () {
      const { escrow, client, freelancer } =
        await loadFixture(activeEscrowFixture);

      await escrow.connect(freelancer).submitMilestone(0);

      await expect(escrow.connect(client).disputeMilestone(0))
        .to.emit(escrow, "MilestoneDisputed")
        .withArgs(0, client.address);

      const milestone = await escrow.getMilestone(0);
      expect(milestone.status).to.equal(3);

      const deal = await escrow.getDeal();
      expect(deal.status).to.equal(3);
    });

    it("Should allow freelancer to dispute pending milestone", async function () {
      const { escrow, freelancer } = await loadFixture(activeEscrowFixture);

      await expect(escrow.connect(freelancer).disputeMilestone(0))
        .to.emit(escrow, "MilestoneDisputed")
        .withArgs(0, freelancer.address);
    });

    it("Should reject dispute from non-party", async function () {
      const { escrow, other, freelancer } =
        await loadFixture(activeEscrowFixture);
      await escrow.connect(freelancer).submitMilestone(0);
      await expect(
        escrow.connect(other).disputeMilestone(0)
      ).to.be.revertedWith("Not a party");
    });

    it("Should reject dispute on approved milestone", async function () {
      const { escrow, client, freelancer } =
        await loadFixture(activeEscrowFixture);
      await escrow.connect(freelancer).submitMilestone(0);
      await escrow.connect(client).approveMilestone(0);
      await expect(
        escrow.connect(client).disputeMilestone(0)
      ).to.be.revertedWith("Cannot dispute");
    });
  });

  describe("Resolve Dispute", function () {
    async function disputedEscrowFixture() {
      const fixture = await loadFixture(activeEscrowFixture);
      await fixture.escrow.connect(fixture.freelancer).submitMilestone(0);
      await fixture.escrow.connect(fixture.client).disputeMilestone(0);
      return fixture;
    }

    it("Should release to freelancer on favorable resolution", async function () {
      const { escrow, freelancer, arbitrator, milestoneAmounts } =
        await loadFixture(disputedEscrowFixture);

      const balanceBefore = await ethers.provider.getBalance(freelancer.address);
      await escrow.connect(arbitrator).resolveDispute(0, true);
      const balanceAfter = await ethers.provider.getBalance(freelancer.address);

      expect(balanceAfter - balanceBefore).to.equal(milestoneAmounts[0]);

      const milestone = await escrow.getMilestone(0);
      expect(milestone.status).to.equal(2);
    });

    it("Should refund to client on unfavorable resolution", async function () {
      const { escrow, client, arbitrator, milestoneAmounts } =
        await loadFixture(disputedEscrowFixture);

      const balanceBefore = await ethers.provider.getBalance(client.address);
      await escrow.connect(arbitrator).resolveDispute(0, false);
      const balanceAfter = await ethers.provider.getBalance(client.address);

      expect(balanceAfter - balanceBefore).to.equal(milestoneAmounts[0]);

      const milestone = await escrow.getMilestone(0);
      expect(milestone.status).to.equal(4);
    });

    it("Should emit DisputeResolved event", async function () {
      const { escrow, arbitrator, milestoneAmounts } =
        await loadFixture(disputedEscrowFixture);

      await expect(escrow.connect(arbitrator).resolveDispute(0, true))
        .to.emit(escrow, "DisputeResolved")
        .withArgs(0, true, milestoneAmounts[0]);
    });

    it("Should reject resolution from non-arbitrator", async function () {
      const { escrow, client } = await loadFixture(disputedEscrowFixture);
      await expect(
        escrow.connect(client).resolveDispute(0, true)
      ).to.be.revertedWith("Not arbitrator");
    });

    it("Should reject resolution on non-disputed", async function () {
      const { escrow, arbitrator, freelancer } =
        await loadFixture(activeEscrowFixture);
      await escrow.connect(freelancer).submitMilestone(0);
      await expect(
        escrow.connect(arbitrator).resolveDispute(0, true)
      ).to.be.revertedWith("Not disputed");
    });

    it("Should return to ACTIVE after all disputes resolved", async function () {
      const { escrow, arbitrator } = await loadFixture(disputedEscrowFixture);
      await escrow.connect(arbitrator).resolveDispute(0, true);
      const deal = await escrow.getDeal();
      expect(deal.status).to.equal(2);
    });
  });

  describe("Completion", function () {
    it("Should complete when all milestones approved", async function () {
      const { escrow, client, freelancer, milestoneAmounts } =
        await loadFixture(activeEscrowFixture);

      for (let i = 0; i < milestoneAmounts.length; i++) {
        await escrow.connect(freelancer).submitMilestone(i);
        await escrow.connect(client).approveMilestone(i);
      }

      const deal = await escrow.getDeal();
      expect(deal.status).to.equal(4);
    });

    it("Should emit DealCompleted event", async function () {
      const { escrow, client, freelancer, milestoneAmounts } =
        await loadFixture(activeEscrowFixture);

      for (let i = 0; i < milestoneAmounts.length - 1; i++) {
        await escrow.connect(freelancer).submitMilestone(i);
        await escrow.connect(client).approveMilestone(i);
      }

      await escrow.connect(freelancer).submitMilestone(milestoneAmounts.length - 1);

      await expect(
        escrow.connect(client).approveMilestone(milestoneAmounts.length - 1)
      ).to.emit(escrow, "DealCompleted");
    });

    it("Should complete with mixed approvals and refunds", async function () {
      const { escrow, client, freelancer, arbitrator, milestoneAmounts } =
        await loadFixture(activeEscrowFixture);

      await escrow.connect(freelancer).submitMilestone(0);
      await escrow.connect(client).approveMilestone(0);

      await escrow.connect(freelancer).submitMilestone(1);
      await escrow.connect(client).disputeMilestone(1);
      await escrow.connect(arbitrator).resolveDispute(1, false);

      await escrow.connect(freelancer).submitMilestone(2);
      await escrow.connect(client).approveMilestone(2);

      const deal = await escrow.getDeal();
      expect(deal.status).to.equal(4);
      expect(deal.releasedAmount).to.equal(
        milestoneAmounts[0] + milestoneAmounts[2]
      );
      expect(deal.refundedAmount).to.equal(milestoneAmounts[1]);
    });
  });

  describe("Security", function () {
    it("Should reject direct ETH transfers", async function () {
      const { escrow, client } = await loadFixture(deployEscrowFixture);
      await expect(
        client.sendTransaction({
          to: await escrow.getAddress(),
          value: ethers.parseEther("1"),
        })
      ).to.be.revertedWith("Use deposit()");
    });
  });
});
