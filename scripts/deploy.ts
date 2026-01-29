import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH");

  const arbitrator = process.env.ARBITRATOR_ADDRESS || deployer.address;
  console.log("Default arbitrator:", arbitrator);

  const EscrowFactory = await ethers.getContractFactory("EscrowFactory");
  const factory = await EscrowFactory.deploy(arbitrator);
  await factory.waitForDeployment();

  const factoryAddress = await factory.getAddress();
  const implementationAddress = await factory.implementation();

  console.log("\n--- Deployment Complete ---");
  console.log("EscrowFactory:", factoryAddress);
  console.log("Escrow Implementation:", implementationAddress);
  console.log("Default Arbitrator:", await factory.defaultArbitrator());
  console.log("Owner:", await factory.owner());

  console.log("\n--- ABI Export ---");
  console.log("Run 'npx hardhat compile' to generate ABIs in artifacts/");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
