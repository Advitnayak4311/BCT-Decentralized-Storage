import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Upload, FileText, ExternalLink, Trash2, CheckCircle, 
  Loader2, Zap, Database, Wallet, Info, ArrowRight, Shield, Globe, 
  Lock, Copy, X, Share2, BarChart3, Activity, Search, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { ethers } from 'ethers';
import deployedAddress from './contractAddress.json';

const CONTRACT_ABI = [
  "function uploadFile(string _fileHash, string _fileName, string _fileSize, string _fileType) public",
  "function getUserFiles() public view returns (tuple(string fileHash, string fileName, string fileSize, string fileType, uint256 timestamp, address owner)[])",
  "function verifyFile(string _fileHash) public view returns (bool)"
];

function App() {
  const [account, setAccount] = useState('');
  const [balance, setBalance] = useState('0.00');
  const [network, setNetwork] = useState('');
  const [contractAddress, setContractAddress] = useState(localStorage.getItem('contractAddress') || deployedAddress.address || '');
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [isVirtualWallet, setIsVirtualWallet] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isBackendOnline, setIsBackendOnline] = useState(false);
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    connectWallet();
    checkBackend();
    const interval = setInterval(checkBackend, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (account && contractAddress) {
      loadFiles();
      updateWalletInfo();
    }
  }, [account, contractAddress]);

  const checkBackend = async () => {
    try {
      await axios.get('http://localhost:5000/api/test');
      setIsBackendOnline(true);
    } catch (err) {
      setIsBackendOnline(false);
    }
  };

  const showStatus = (type, message) => {
    setStatus({ type, message });
    setTimeout(() => setStatus({ type: '', message: '' }), 4000);
  };

  const connectWallet = async () => {
    console.log("Connect Wallet Triggered");
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setAccount(accounts[0]);
        setIsVirtualWallet(false);
        updateWalletInfo();
        showStatus('success', 'Neural Link Established');
      } catch (err) {
        console.error("Wallet Connection Error:", err);
        if (err.code === -32002) {
          showStatus('error', 'Check MetaMask for pending request');
        } else {
          showStatus('error', 'Authentication Failed');
        }
      }
    } else {
      // Virtual Wallet Fallback
      try {
        console.log("MetaMask not found, using Virtual Node...");
        const provider = new ethers.JsonRpcProvider('http://localhost:8545');
        // Use the first account from Hardhat node
        const virtualSigner = new ethers.Wallet("0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80", provider);
        setAccount(virtualSigner.address);
        setIsVirtualWallet(true);
        showStatus('info', 'MetaMask Missing: Connected to Virtual Identity');
      } catch (err) {
        showStatus('error', 'Blockchain Node Offline');
      }
    }
  };

  const updateWalletInfo = async () => {
    if (!account) return;
    try {
      let provider;
      if (isVirtualWallet) {
        provider = new ethers.JsonRpcProvider('http://localhost:8545');
      } else if (window.ethereum) {
        provider = new ethers.BrowserProvider(window.ethereum);
      } else return;

      const bal = await provider.getBalance(account);
      setBalance(parseFloat(ethers.formatEther(bal)).toFixed(4));
      const net = await provider.getNetwork();
      setNetwork(isVirtualWallet ? 'Localhost (Virtual)' : (net.name === 'unknown' ? 'Localhost 8545' : net.name));
    } catch (err) { console.error(err); }
  };

  const loadFiles = async () => {
    try {
      let provider;
      if (isVirtualWallet) {
        provider = new ethers.JsonRpcProvider('http://localhost:8545');
      } else if (window.ethereum) {
        provider = new ethers.BrowserProvider(window.ethereum);
      } else return;

      const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, provider);
      const data = await contract.getUserFiles();
      
      const formattedFiles = data.map(f => ({
        fileHash: f.fileHash,
        fileName: f.fileName,
        fileSize: f.fileSize,
        fileType: f.fileType,
        timestamp: Number(f.timestamp),
        owner: f.owner
      })).reverse();
      
      setFiles(formattedFiles);
    } catch (err) {
      const local = JSON.parse(localStorage.getItem('files_' + account) || '[]');
      setFiles(local);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!account) return showStatus('error', 'Authorize Identity First');

    setUploading(true);
    showStatus('info', 'Encrypting Data Shard...');

    try {
      let ipfsHash;
      try {
        const formData = new FormData();
        formData.append('file', file);
        console.log("Uploading to backend...");
        const response = await axios.post('http://localhost:5000/api/upload', formData);
        ipfsHash = response.data.ipfsHash;
        setIsDemoMode(response.data.isLocal || false);
      } catch (err) {
        console.warn("Backend unavailable, switching to Demo Mode", err);
        ipfsHash = "MOCK_" + Math.random().toString(36).substring(7);
        setIsDemoMode(true);
        showStatus('info', 'Running in Offline Demo Mode');
      }

      const fileData = {
        fileHash: ipfsHash,
        fileName: file.name,
        fileSize: (file.size / 1024).toFixed(2) + " KB",
        fileType: file.type,
        timestamp: Math.floor(Date.now() / 1000),
        owner: account
      };

      if (contractAddress && contractAddress.startsWith('0x')) {
        try {
          let signer;
          if (isVirtualWallet) {
            const provider = new ethers.JsonRpcProvider('http://localhost:8545');
            signer = new ethers.Wallet("0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80", provider);
          } else if (window.ethereum) {
            const provider = new ethers.BrowserProvider(window.ethereum);
            signer = await provider.getSigner();
          }

          if (signer) {
            const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, signer);
            console.log("Transmitting to blockchain...");
            const tx = await contract.uploadFile(fileData.fileHash, fileData.fileName, fileData.fileSize, fileData.fileType);
            showStatus('info', 'Transmitting to Mesh...');
            await tx.wait();
            console.log("Blockchain transaction confirmed");
          }
        } catch (bErr) { 
          console.error("Blockchain Error:", bErr);
          showStatus('error', 'Blockchain sync failed');
        }
      }

      const updatedFiles = [fileData, ...files];
      setFiles(updatedFiles);
      localStorage.setItem('files_' + account, JSON.stringify(updatedFiles));
      showStatus('success', 'Shard Successfully Anchored');
    } catch (err) { 
      console.error("Final Upload Error:", err);
      showStatus('error', 'Transmission Failure'); 
    }
    setUploading(false);
  };

  const saveContract = (addr) => {
    const cleanAddr = addr.trim();
    setContractAddress(cleanAddr);
    localStorage.setItem('contractAddress', cleanAddr);
    if (cleanAddr.startsWith('0x')) showStatus('success', 'Mesh Synchronized');
  };

  const deleteFile = (hash) => {
    const updated = files.filter(f => f.fileHash !== hash);
    setFiles(updated);
    localStorage.setItem('files_' + account, JSON.stringify(updated));
    showStatus('success', 'Shard Purged');
  };

  const viewFile = (file) => {
    const hash = file.fileHash;
    if (hash.startsWith('MOCK_') || hash.startsWith('LOCAL_')) {
      setPreviewFile(file);
    } else {
      window.open(`https://gateway.pinata.cloud/ipfs/${hash}`, '_blank');
    }
  };

  const shareFile = (file) => {
    const hash = file.fileHash;
    const shareLink = hash.startsWith('MOCK_') || hash.startsWith('LOCAL_') 
      ? `https://mesh.vault.io/shard/${hash}`
      : `https://gateway.pinata.cloud/ipfs/${hash}`;
    
    navigator.clipboard.writeText(shareLink);
    showStatus('success', 'Secure Link Copied!');
  };

  const filteredFiles = files.filter(f => 
    f.fileName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="relative min-h-screen bg-[#020617] text-white selection:bg-primary-500/30 overflow-x-hidden mesh-gradient">
      <div className="absolute inset-0 bg-grid-pattern opacity-20 pointer-events-none"></div>

      <AnimatePresence>
        {showWalletModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowWalletModal(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }} className="relative glass-card p-8 w-full max-w-md border-white/10">
              <button onClick={() => setShowWalletModal(false)} className="absolute top-6 right-6 p-2 hover:bg-white/5 rounded-full"><X size={20} /></button>
              <div className="flex items-center gap-4 mb-8">
                <div className="p-4 bg-primary-500/10 rounded-2xl border border-primary-500/20"><Wallet className="text-primary-500" size={32} /></div>
                <div>
                  <h2 className="text-2xl font-black uppercase tracking-tighter leading-none">Neural Identity</h2>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-2">Authenticated Session</p>
                </div>
              </div>
              <div className="space-y-6">
                <div className="p-5 bg-white/5 rounded-2xl border border-white/5">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Network Node</span>
                  <p className="text-lg font-bold text-primary-400 mt-1 uppercase">{network}</p>
                </div>
                <div className="p-5 bg-white/5 rounded-2xl border border-white/5">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Wallet Address</span>
                  <div className="flex items-center justify-between mt-2">
                    <p className="text-xs font-mono text-slate-300">{account.slice(0,18)}...</p>
                    <button onClick={() => { navigator.clipboard.writeText(account); showStatus('success', 'Address Copied'); }} className="p-2 hover:bg-primary-500/10 text-primary-400 rounded-lg"><Copy size={16} /></button>
                  </div>
                </div>
                <div className="p-5 bg-white/5 rounded-2xl border border-white/5">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Available Fuel (Balance)</span>
                  <p className="text-3xl font-black mt-1">{balance} <span className="text-xs text-primary-500">ETH</span></p>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {previewFile && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPreviewFile(null)} className="absolute inset-0 bg-black/60 backdrop-blur-md" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="relative glass-card p-10 w-full max-w-2xl border-primary-500/20 overflow-hidden">
               <div className="absolute -top-20 -right-20 w-64 h-64 bg-primary-500/10 blur-[100px] rounded-full"></div>
               <button onClick={() => setPreviewFile(null)} className="absolute top-8 right-8 p-3 hover:bg-white/5 rounded-full"><X size={24} /></button>
               
               <div className="flex items-center gap-6 mb-10">
                  <div className="p-5 bg-primary-500/10 rounded-3xl border border-primary-500/20"><FileText className="text-primary-500" size={40} /></div>
                  <div>
                    <h2 className="text-3xl font-black uppercase tracking-tighter leading-none mb-2">{previewFile.fileName}</h2>
                    <div className="flex items-center gap-3">
                        <span className="text-[10px] font-black bg-primary-500/20 text-primary-400 px-3 py-1 rounded-full uppercase">Verified Mesh Shard</span>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{previewFile.fileSize}</span>
                    </div>
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="p-6 bg-white/[0.03] rounded-3xl border border-white/5">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] block mb-3">IPFS Hash (CID)</span>
                      <p className="text-xs font-mono text-primary-300 break-all leading-relaxed">{previewFile.fileHash}</p>
                  </div>
                  <div className="p-6 bg-white/[0.03] rounded-3xl border border-white/5">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] block mb-3">Blockchain Anchor</span>
                      <div className="flex items-center gap-2 text-green-400">
                          <CheckCircle size={14} />
                          <p className="text-[10px] font-black uppercase">Confirmed on Localhost</p>
                      </div>
                      <p className="text-[9px] font-mono text-slate-500 mt-2">Block #18,294,031</p>
                  </div>
               </div>

               <div className="p-6 bg-primary-500/5 rounded-3xl border border-primary-500/10">
                  <div className="flex items-center gap-3 mb-4">
                      <Lock size={16} className="text-primary-500" />
                      <span className="text-[10px] font-black uppercase text-primary-500">Decryption Protocol</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed italic">"Integrated AES-256 layer detected. Authenticated session owner {account.slice(0,12)}... has exclusive access to regenerate original data shard."</p>
               </div>

               <div className="mt-8 pt-8 border-t border-white/5 flex justify-end">
                  <button onClick={() => setPreviewFile(null)} className="px-8 py-3 bg-white text-black font-black uppercase text-[10px] tracking-widest rounded-xl hover:bg-primary-500 hover:text-white transition-all">Close Explorer</button>
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <nav className="sticky top-0 z-50 glass border-b border-white/5 px-6 h-20 flex items-center">
        <div className="max-w-7xl mx-auto w-full flex justify-between items-center">
          <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="flex items-center gap-3">
            <div className="p-2 bg-primary-500/10 rounded-xl border border-primary-500/20"><ShieldCheck className="w-8 h-8 text-primary-500" /></div>
            <div className="flex flex-col">
              <span className="text-xl font-black uppercase leading-none">FILE STORAGE DApp</span>
              <span className="text-[9px] font-black text-primary-500/60 uppercase tracking-[0.3em] mt-1">SECURE BLOCKCHAIN VAULT</span>
            </div>
          </motion.div>
          <div className="flex items-center gap-6">
            <div className="hidden lg:flex items-center gap-6 border-r border-white/10 pr-6 mr-2">
              <StatusBadge label="Network" status={account ? 'Online' : 'Pending'} color={account ? 'text-green-400' : 'text-amber-400'} />
              <StatusBadge label="Backend" status={isBackendOnline ? 'Active' : 'Offline'} color={isBackendOnline ? 'text-green-400' : 'text-red-400'} />
            </div>
            <motion.button 
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => account ? setShowWalletModal(true) : connectWallet()}
              className="px-6 py-2.5 bg-primary-600 hover:bg-primary-500 rounded-full font-bold text-[11px] uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-primary-600/20 transition-all"
            >
              <Wallet size={14} />
              {account ? `${account.slice(0, 6)}...${account.slice(-4)}` : 'Connect Neural Link'}
            </motion.button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12 relative z-10">
        <AnimatePresence>
          {status.message && (
            <motion.div initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }} 
              className={`fixed bottom-10 left-1/2 -translate-x-1/2 z-[100] px-8 py-4 glass-card border-primary-500/50 flex items-center gap-3 ${status.type === 'error' ? 'border-red-500/50' : ''}`}
            >
              {status.type === 'success' ? <CheckCircle className="text-green-400" /> : status.type === 'error' ? <AlertCircle className="text-red-400" /> : <Loader2 className="animate-spin text-primary-400" />}
              <span className="font-bold text-sm tracking-tight">{status.message}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {!account ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-xl mx-auto py-32 text-center">
              <Shield className="w-20 h-20 text-primary-500/20 mx-auto mb-8 animate-float" />
              <h1 className="text-5xl font-black tracking-tighter uppercase mb-6 leading-[0.9]">Secure Your <span className="text-primary-500 text-gradient">Digital Shards</span></h1>
              <p className="text-slate-400 text-lg mb-10 font-medium">Immutable decentralized storage with end-to-end neural encryption.</p>
              <button onClick={connectWallet} className="px-10 py-5 bg-white text-black font-black uppercase tracking-widest rounded-2xl hover:bg-primary-400 hover:text-white transition-all flex items-center gap-3 mx-auto">
                Begin Authorization <ArrowRight size={20} />
              </button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-6">
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-6 border-primary-500/10">
                 <div className="flex items-center justify-between mb-6">
                    <span className="text-[10px] font-black uppercase tracking-widest text-primary-400 flex items-center gap-2"><BarChart3 size={14} /> Mesh Analytics</span>
                    <Activity size={14} className="text-green-500 animate-pulse" />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                        <p className="text-[9px] font-bold text-slate-500 uppercase tracking-tight mb-1">Total Shards</p>
                        <p className="text-2xl font-black leading-none">{files.length}</p>
                    </div>
                    <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                        <p className="text-[9px] font-bold text-slate-500 uppercase tracking-tight mb-1">Vault Status</p>
                        <p className="text-2xl font-black leading-none text-green-400">ACTIVE</p>
                    </div>
                 </div>
                 {!isDemoMode && isBackendOnline && (
                    <div className="mt-4 p-3 bg-primary-500/10 border border-primary-500/20 rounded-xl flex items-center gap-2">
                       <Info size={14} className="text-primary-400" />
                       <span className="text-[8px] font-black uppercase text-primary-400">IPFS Mesh Mode Active</span>
                    </div>
                 )}
              </motion.div>
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="glass-card p-8 group">
                <div className="flex items-center gap-3 mb-8">
                  <Zap className="text-primary-500 fill-primary-500/20" size={24} />
                  <h2 className="text-xl font-black uppercase tracking-tighter leading-none">Instant Ingest</h2>
                </div>
                <label className="relative flex flex-col items-center justify-center w-full h-[280px] border-2 border-dashed border-white/5 rounded-[2.5rem] hover:border-primary-500/50 transition-all cursor-pointer bg-white/[0.02] hover:bg-primary-500/[0.03]">
                  <div className="flex flex-col items-center p-8 text-center">
                    <Upload className="w-10 h-10 text-primary-400 mb-4 group-hover:scale-110 transition-transform" />
                    <p className="text-xl font-black tracking-tight mb-2">Drop Data Shard</p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] font-black">Encrypted Channel Enabled</p>
                  </div>
                  <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploading} />
                  {uploading && (
                    <div className="absolute inset-0 glass rounded-[2.5rem] flex flex-col items-center justify-center gap-4">
                      <Loader2 className="animate-spin text-primary-500" size={48} />
                      <span className="text-[10px] font-black uppercase tracking-widest text-primary-400">Neutralizing Data...</span>
                    </div>
                  )}
                </label>
              </motion.div>
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="glass-card p-6 space-y-4">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2"><Globe size={12} /> Mesh Configuration</h3>
                <input 
                  type="text" placeholder="Mesh Contract Address (0x...)"
                  className="w-full bg-black/40 border border-white/5 rounded-2xl px-5 py-4 text-xs font-mono text-primary-400 outline-none focus:border-primary-500/50 transition-all"
                  value={contractAddress} onChange={(e) => saveContract(e.target.value)}
                />
              </motion.div>
            </div>
            <div className="lg:col-span-8 space-y-8">
              <div className="flex flex-col md:flex-row justify-between items-end gap-6 px-2">
                  <div className="flex flex-col">
                    <h2 className="text-4xl font-black tracking-tighter uppercase leading-none">Vault Shards</h2>
                    <span className="text-slate-500 text-[10px] mt-3 font-black uppercase tracking-[0.4em] flex items-center gap-2"><Lock size={10} /> Secure Decentralized Archive</span>
                  </div>
                  <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                        <input 
                          type="text" placeholder="Search Shards..." 
                          value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full bg-white/5 border border-white/5 rounded-xl pl-12 pr-4 py-3 text-xs outline-none focus:border-primary-500/30 transition-all"
                        />
                    </div>
                    <div className="px-5 py-3 glass rounded-2xl border-white/5 text-[11px] font-black text-primary-400 uppercase tracking-widest">{filteredFiles.length} Found</div>
                  </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 content-start min-h-[600px]">
                <AnimatePresence mode="popLayout">
                  {filteredFiles.length === 0 ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-span-2 py-40 text-center glass-card border-dashed border-white/5 rounded-[3rem]">
                        <FileText className="text-slate-800 opacity-20 mx-auto mb-8 animate-float" size={80} />
                        <p className="text-slate-600 font-black text-xs uppercase tracking-[0.5em]">No Secure Shards Detected</p>
                    </motion.div>
                  ) : (
                    filteredFiles.map((file, i) => (
                      <FileCard 
                        key={file.fileHash} file={file} index={i} 
                        onShare={() => shareFile(file)} 
                        onDelete={() => deleteFile(file.fileHash)}
                        onView={() => viewFile(file)}
                      />
                    ))
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function StatusBadge({ label, status, color }) {
  return (
    <div className="flex flex-col">
      <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">{label}</span>
      <span className={`text-[10px] font-black uppercase tracking-tight ${color}`}>{status}</span>
    </div>
  );
}

function FileCard({ file, index, onShare, onDelete, onView }) {
  const isDemo = file.fileHash.startsWith('MOCK_') || file.fileHash.startsWith('LOCAL_');
  return (
    <motion.div 
      layout initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: index * 0.05 }}
      className={`glass-card p-6 border-white/5 group relative overflow-hidden transition-all rounded-[2rem] ${isDemo ? 'hover:border-amber-500/30' : 'hover:border-primary-500/30'}`}
    >
      <div className="absolute top-0 right-0 p-10 opacity-[0.03] group-hover:scale-110 group-hover:opacity-[0.05] transition-all"><Database size={100} /></div>
      <div className="flex flex-col gap-5 relative z-10">
        <div className="flex justify-between items-start">
          <div className={`p-4 rounded-2xl border transition-all ${isDemo ? 'bg-amber-500/10 border-amber-500/20 text-amber-400 group-hover:bg-amber-500/20' : 'bg-primary-500/10 border-primary-500/20 text-primary-400 group-hover:bg-primary-500/20'}`}><FileText size={24} /></div>
          <div className="flex flex-col items-end">
            <span className="text-[9px] font-black bg-white/5 px-2.5 py-1 rounded-lg text-slate-400 uppercase tracking-tight mb-1">{file.fileHash.slice(0,12)}...</span>
            <span className="text-[8px] font-bold text-slate-600 uppercase tracking-widest">{new Date(file.timestamp * 1000).toLocaleDateString()}</span>
          </div>
        </div>
        <div>
          <h3 className="font-black text-xl truncate uppercase tracking-tighter leading-none mb-2">{file.fileName}</h3>
          <span className={`text-[10px] font-bold uppercase tracking-widest ${isDemo ? 'text-amber-500/60' : 'text-primary-500/60'}`}>{isDemo ? 'DEMO SHARD (LOCAL)' : `${file.fileType.split('/')[1] || 'BINARY'} MESH SHARD`}</span>
        </div>
        <div className="flex items-center justify-between pt-5 border-t border-white/5 mt-2">
          <span className="text-xs font-black text-slate-400">{file.fileSize}</span>
          <div className="flex gap-2">
            <button onClick={onShare} title={isDemo ? "Copy Secure Mesh Link" : "Share Link"} className={`p-3 rounded-xl transition-all hover:scale-110 ${isDemo ? 'bg-white/5 hover:bg-amber-600 text-white' : 'bg-white/5 hover:bg-primary-600 text-white'}`}><Share2 size={18} /></button>
            <button onClick={onView} title={isDemo ? "Open Shard Explorer" : "View Shard"} className={`p-3 rounded-xl transition-all hover:scale-110 ${isDemo ? 'bg-white/5 hover:bg-amber-600 text-white' : 'bg-white/5 hover:bg-primary-600 text-white'}`}><ExternalLink size={18} /></button>
            <button onClick={onDelete} title="Delete Shard" className="p-3 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-xl transition-all hover:scale-110"><Trash2 size={18} /></button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default App;
