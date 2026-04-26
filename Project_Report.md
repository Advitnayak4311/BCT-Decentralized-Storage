# Project Report: Decentralized File Storage DApp

## 1. Title Page
**Project Title:** Decentralized File Storage DApp using Blockchain  
**Academic Year:** 2025-2026  
**Subject:** Blockchain Technology (6th Semester)

---

## 2. Problem Statement
Traditional cloud storage solutions (Google Drive, Dropbox, etc.) are centralized, meaning a single entity controls the data. This central point of failure poses risks such as data breaches, censorship, and lack of transparency. Users have little control over how their data is stored or accessed, and pricing is often determined by the provider.

---

## 3. Objectives
- To build a decentralized file storage system that eliminates central authority.
- To ensure data integrity and immutability using Ethereum Smart Contracts.
- To provide secure, distributed storage using IPFS (InterPlanetary File System).
- To implement client-side encryption for enhanced privacy.
- To demonstrate core blockchain concepts: Decentralization, Hashing, and Smart Contracts.

---

## 4. System Architecture Diagram
```mermaid
graph TD
    User([User with MetaMask]) -->|Upload File| React_Frontend[React.js Frontend]
    React_Frontend -->|Encrypt File| Crypto_JS[Crypto-JS]
    Crypto_JS -->|Encrypted Data| Node_Server[Node.js Express Server]
    Node_Server -->|Pin to IPFS| IPFS_Network[Pinata IPFS Gateway]
    IPFS_Network -->|Return CID Hash| Node_Server
    Node_Server -->|Return CID Hash| React_Frontend
    React_Frontend -->|uploadFile CID| Smart_Contract[Solidity Smart Contract]
    Smart_Contract -->|Store CID & Metadata| Ethereum[Ethereum Blockchain]
    
    Ethereum -.->|Retrieve File List| React_Frontend
    React_Frontend -.->|Download CID| IPFS_Network
    IPFS_Network -.->|Encrypted Data| React_Frontend
```

---

## 5. Technology Stack
- **Frontend:** React.js, Tailwind CSS (for modern UI), Framer Motion (animations).
- **Backend:** Node.js, Express (handles IPFS pinning and encryption bridge).
- **Blockchain:** Ethereum (Local Hardhat network).
- **Smart Contract:** Solidity (^0.8.19).
- **Storage:** IPFS (via Pinata API).
- **Library:** Ethers.js (v6) for blockchain interaction.

---

## 6. Working of the System
1. **Wallet Connection:** The user connects their MetaMask wallet to the DApp.
2. **File Selection:** The user selects a file (PDF, Image, etc.) via a drag-and-drop interface.
3. **Encryption:** The file is converted to a Base64 string and encrypted using AES-256 on the server-side before being sent to IPFS.
4. **IPFS Pinning:** The encrypted file is pinned to IPFS, and a unique Content Identifier (CID) is generated.
5. **Blockchain Transaction:** The CID, along with metadata (name, size, type), is stored on the Ethereum blockchain via a smart contract.
6. **Retrieval:** Users can view their files in a dashboard. Clicking "View" fetches the encrypted data from IPFS using the stored CID.

---

## 7. Blockchain Concepts Used
- **Decentralization:** Data is split and stored across a global network (IPFS), while ownership records are decentralized (Ethereum).
- **Smart Contracts:** Automated code that manages the logic of file uploads and ownership without intermediaries.
- **Hashing (IPFS CID):** Content-addressed storage ensures that any change in the file results in a different hash, ensuring data integrity.
- **Immutability:** Once a record is stored on the blockchain, it cannot be altered or deleted.
- **Wallet Authentication:** Users use private keys (via MetaMask) to sign transactions, providing native security.

---

## 8. Conclusion
This project successfully demonstrates the power of Decentralized Web (Web3). By combining IPFS for storage and Ethereum for logic, we have created a secure, censorship-resistant, and transparent file management system that is far superior to traditional centralized alternatives for privacy-conscious users.

---

## 9. Setup Instructions
1.  **Clone the Repository**
2.  **Environment Variables:** Create a `.env` file in the root with your Pinata API keys.
3.  **Install Root Dependencies:** `npm install`
4.  **Install Client & Server:** 
    - `cd client && npm install`
    - `cd server && npm install`
5.  **Compile & Deploy Contracts:**
    - `npx hardhat node` (in one terminal)
    - `npx hardhat run scripts/deploy.js --network localhost` (in another)
6.  **Run Server:** `cd server && node index.js`
7.  **Run Client:** `cd client && npm run dev`
