# BCT Storage - Decentralized File Management

A modern, blockchain-based decentralized file storage DApp built for a 6th-semester engineering project.

## Features
- **MetaMask Integration:** Securely connect your Ethereum wallet.
- **Client-side Encryption:** Files are encrypted with AES-256 before upload.
- **IPFS Storage:** Perpetual decentralized storage using Pinata/IPFS.
- **Blockchain Records:** Ownership and file hashes are permanently stored on Ethereum.
- **Premium UI:** sleek dark mode, framer-motion animations, and responsive layout.

## Tech Stack
- React.js + Tailwind CSS + Framer Motion
- Node.js + Express
- Solidity + Hardhat
- IPFS (Pinata)
- Ethers.js

## Quick Start

### 1. Prerequisite
- Node.js (v18+)
- MetaMask Browser Extension
- Pinata API Keys (Get them at [pinata.cloud](https://pinata.cloud/))

### 2. Environment Setup
Create a `.env` file in the root directory:
```env
PINATA_API_KEY=your_key
PINATA_API_SECRET=your_secret
SECRET_KEY=any_random_string_for_encryption
```

### 3. Installation
```bash
npm install
cd client && npm install
cd ../server && npm install
```

### 4. Deployment
1. Start local blockchain:
```bash
npx hardhat node
```
2. Deploy contract (in a new terminal):
```bash
npx hardhat run scripts/deploy.js --network localhost
```

### 5. Running the App
1. Start Backend Server:
```bash
cd server
node index.js
```
2. Start Frontend Client:
```bash
cd client
npm run dev
```

## Project Structure
- `client/`: React frontend application.
- `server/`: Node.js backend for IPFS bridge and encryption.
- `contracts/`: Solidity smart contracts.
- `scripts/`: Hardhat deployment scripts.
- `Project_Report.md`: Full academic report for submission.
