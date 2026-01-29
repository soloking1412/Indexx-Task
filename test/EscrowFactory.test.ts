import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { expect } from "chai";
import { ethers } from "hardhat";

describe("EscrowFactory", function () {
  async function deployFactoryFixture() {
    const [owner, client, freelancer, arbitrator, other] =
      await ethers.getSigners();

    const EscrowFactory = await ethers.getContractFactory("EscrowFactory");
    const factory = await EscrowFactory.deploy(arbitrator.address);

    const milestoneAmounts = [
      ethers.parseEther("1"),
      ethers.parseEther("2"),
    ];
    const milestoneDeadlines = [0, 0];
    const milestoneDescriptions = ["Design", "Development"];

    return {
      factory,
      owner,
      client,
      freelancer,
      arbitrator,
      other,
      milestoneAmounts,
      milestoneDeadlines,
      milestoneDescriptions,
    };
  }

  describe("Deployment", function () {
    it("Should set default arbitrator", async function () {
      const { factory, arbitrator } = await loadFixture(deployFactoryFixture);
      expect(await factory.defaultArbitrator()).to.equal(arbitrator.address);
    });

    it("Should set owner", async function () {
      const { factory, owner } = await loadFixture(deployFactoryFixture);
      expect(await factory.owner()).to.equal(owner.address);
    });

    it("Should deploy implementation", async function () {
      const { factory } = await loadFixture(deployFactoryFixture);
      expect(await factory.implementation()).to.not.equal(ethers.ZeroAddress);
    });

    it("Should reject zero arbitrator", async function () {
      const EscrowFactory = await ethers.getContractFactory("EscrowFactory");
      await expect(
        EscrowFactory.deploy(ethers.ZeroAddress)
      ).to.be.revertedWith("Invalid arbitrator");
    });
  });

  describe("Create Escrow", function () {
    it("Should create escrow with default arbitrator", async function () {
      const {
        factory,
        client,
        freelancer,
        arbitrator,
        milestoneAmounts,
        milestoneDeadlines,
        milestoneDescriptions,
      } = await loadFixture(deployFactoryFixture);

      const total = milestoneAmounts.reduce((a, b) => a + b, 0n);

      await expect(
        factory
          .connect(client)
          .createEscrow(
            freelancer.address,
            milestoneAmounts,
            milestoneDeadlines,
            milestoneDescriptions
          )
      )
        .to.emit(factory, "EscrowCreated")
        .withArgs(
          (addr: string) => addr !== ethers.ZeroAddress,
          client.address,
          freelancer.address,
          total
        );

      expect(await factory.getEscrowCount()).to.equal(1);
    });

    it("Should create escrow with custom arbitrator", async function () {
      const {
        factory,
        client,
        freelancer,
        other,
        milestoneAmounts,
        milestoneDeadlines,
        milestoneDescriptions,
      } = await loadFixture(deployFactoryFixture);

      await factory
        .connect(client)
        .createEscrowWithArbitrator(
          freelancer.address,
          other.address,
          milestoneAmounts,
          milestoneDeadlines,
          milestoneDescriptions
        );

      const escrows = await factory.getClientEscrows(client.address);
      const Escrow = await ethers.getContractFactory("Escrow");
      const escrow = Escrow.attach(escrows[0]);

      const deal = await escrow.getDeal();
      expect(deal.arbitrator).to.equal(other.address);
    });

    it("Should track client escrows", async function () {
      const {
        factory,
        client,
        freelancer,
        milestoneAmounts,
        milestoneDeadlines,
        milestoneDescriptions,
      } = await loadFixture(deployFactoryFixture);

      await factory
        .connect(client)
        .createEscrow(
          freelancer.address,
          milestoneAmounts,
          milestoneDeadlines,
          milestoneDescriptions
        );

      const escrows = await factory.getClientEscrows(client.address);
      expect(escrows.length).to.equal(1);
    });

    it("Should track freelancer escrows", async function () {
      const {
        factory,
        client,
        freelancer,
        milestoneAmounts,
        milestoneDeadlines,
        milestoneDescriptions,
      } = await loadFixture(deployFactoryFixture);

      await factory
        .connect(client)
        .createEscrow(
          freelancer.address,
          milestoneAmounts,
          milestoneDeadlines,
          milestoneDescriptions
        );

      const escrows = await factory.getFreelancerEscrows(freelancer.address);
      expect(escrows.length).to.equal(1);
    });

    it("Should initialize escrow correctly", async function () {
      const {
        factory,
        client,
        freelancer,
        arbitrator,
        milestoneAmounts,
        milestoneDeadlines,
        milestoneDescriptions,
      } = await loadFixture(deployFactoryFixture);

      await factory
        .connect(client)
        .createEscrow(
          freelancer.address,
          milestoneAmounts,
          milestoneDeadlines,
          milestoneDescriptions
        );

      const escrows = await factory.getClientEscrows(client.address);
      const Escrow = await ethers.getContractFactory("Escrow");
      const escrow = Escrow.attach(escrows[0]);

      const deal = await escrow.getDeal();
      expect(deal.client).to.equal(client.address);
      expect(deal.freelancer).to.equal(freelancer.address);
      expect(deal.arbitrator).to.equal(arbitrator.address);
      expect(deal.status).to.equal(0);

      expect(await escrow.getMilestoneCount()).to.equal(
        milestoneAmounts.length
      );
    });
  });

  describe("Multiple Escrows", function () {
    it("Should track multiple escrows per client", async function () {
      const {
        factory,
        client,
        freelancer,
        other,
        milestoneAmounts,
        milestoneDeadlines,
        milestoneDescriptions,
      } = await loadFixture(deployFactoryFixture);

      await factory
        .connect(client)
        .createEscrow(
          freelancer.address,
          milestoneAmounts,
          milestoneDeadlines,
          milestoneDescriptions
        );

      await factory
        .connect(client)
        .createEscrow(
          other.address,
          milestoneAmounts,
          milestoneDeadlines,
          milestoneDescriptions
        );

      const escrows = await factory.getClientEscrows(client.address);
      expect(escrows.length).to.equal(2);
      expect(await factory.getEscrowCount()).to.equal(2);
    });

    it("Should track escrows for freelancer with multiple clients", async function () {
      const {
        factory,
        client,
        freelancer,
        other,
        milestoneAmounts,
        milestoneDeadlines,
        milestoneDescriptions,
      } = await loadFixture(deployFactoryFixture);

      await factory
        .connect(client)
        .createEscrow(
          freelancer.address,
          milestoneAmounts,
          milestoneDeadlines,
          milestoneDescriptions
        );

      await factory
        .connect(other)
        .createEscrow(
          freelancer.address,
          milestoneAmounts,
          milestoneDeadlines,
          milestoneDescriptions
        );

      const escrows = await factory.getFreelancerEscrows(freelancer.address);
      expect(escrows.length).to.equal(2);
    });
  });

  describe("Admin Functions", function () {
    it("Should allow owner to update implementation", async function () {
      const { factory, owner } = await loadFixture(deployFactoryFixture);

      const Escrow = await ethers.getContractFactory("Escrow");
      const newImpl = await Escrow.deploy();

      const oldImpl = await factory.implementation();

      await expect(
        factory.connect(owner).updateImplementation(await newImpl.getAddress())
      )
        .to.emit(factory, "ImplementationUpdated")
        .withArgs(oldImpl, await newImpl.getAddress());

      expect(await factory.implementation()).to.equal(
        await newImpl.getAddress()
      );
    });

    it("Should allow owner to update default arbitrator", async function () {
      const { factory, owner, other, arbitrator } =
        await loadFixture(deployFactoryFixture);

      await expect(
        factory.connect(owner).updateDefaultArbitrator(other.address)
      )
        .to.emit(factory, "DefaultArbitratorUpdated")
        .withArgs(arbitrator.address, other.address);

      expect(await factory.defaultArbitrator()).to.equal(other.address);
    });

    it("Should reject non-owner updating implementation", async function () {
      const { factory, other } = await loadFixture(deployFactoryFixture);

      const Escrow = await ethers.getContractFactory("Escrow");
      const newImpl = await Escrow.deploy();

      await expect(
        factory.connect(other).updateImplementation(await newImpl.getAddress())
      ).to.be.revertedWithCustomError(factory, "OwnableUnauthorizedAccount");
    });

    it("Should reject non-owner updating arbitrator", async function () {
      const { factory, other } = await loadFixture(deployFactoryFixture);

      await expect(
        factory.connect(other).updateDefaultArbitrator(other.address)
      ).to.be.revertedWithCustomError(factory, "OwnableUnauthorizedAccount");
    });

    it("Should reject zero address for implementation", async function () {
      const { factory, owner } = await loadFixture(deployFactoryFixture);

      await expect(
        factory.connect(owner).updateImplementation(ethers.ZeroAddress)
      ).to.be.revertedWith("Invalid address");
    });

    it("Should reject zero address for arbitrator", async function () {
      const { factory, owner } = await loadFixture(deployFactoryFixture);

      await expect(
        factory.connect(owner).updateDefaultArbitrator(ethers.ZeroAddress)
      ).to.be.revertedWith("Invalid address");
    });
  });

  describe("Full Integration", function () {
    it("Should complete full flow through factory-created escrow", async function () {
      const {
        factory,
        client,
        freelancer,
        milestoneAmounts,
        milestoneDeadlines,
        milestoneDescriptions,
      } = await loadFixture(deployFactoryFixture);

      await factory
        .connect(client)
        .createEscrow(
          freelancer.address,
          milestoneAmounts,
          milestoneDeadlines,
          milestoneDescriptions
        );

      const escrows = await factory.getClientEscrows(client.address);
      const Escrow = await ethers.getContractFactory("Escrow");
      const escrow = Escrow.attach(escrows[0]);

      const total = milestoneAmounts.reduce((a, b) => a + b, 0n);

      await escrow.connect(client).deposit({ value: total });
      await escrow.connect(freelancer).accept();

      for (let i = 0; i < milestoneAmounts.length; i++) {
        await escrow.connect(freelancer).submitMilestone(i);
        await escrow.connect(client).approveMilestone(i);
      }

      const deal = await escrow.getDeal();
      expect(deal.status).to.equal(4);
      expect(deal.releasedAmount).to.equal(total);
    });
  });
});
