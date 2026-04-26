const hre = require("hardhat");

async function main() {
  console.log("Deploying DecentralizedStorage...");

  const DecentralizedStorage = await hre.ethers.getContractFactory("DecentralizedStorage");
  const decentralizedStorage = await DecentralizedStorage.deploy();

  await decentralizedStorage.waitForDeployment();

  const address = await decentralizedStorage.getAddress();
  console.log("DecentralizedStorage deployed to:", address);

  // Save address for frontend to auto-pick up
  const fs = require("fs");
  const path = require("path");
  const addressData = JSON.stringify({ address: address }, null, 2);
  
  // Save to root
  fs.writeFileSync("deployedAddress.json", addressData);
  // Save to client
  const clientPath = path.join(__dirname, "..", "client", "src", "contractAddress.json");
  fs.writeFileSync(clientPath, addressData);
  console.log("Address saved to contractAddress.json");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
