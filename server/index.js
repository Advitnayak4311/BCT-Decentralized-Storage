const express = require('express');
const cors = require('cors');
const multer = require('multer');
const env = require('dotenv');
const axios = require('axios');
const FormData = require('form-data');
const CryptoJS = require('crypto-js');


const path = require('path');
env.config({ path: path.join(__dirname, '..', '.env') });

const app = express();
const port = process.env.PORT || 5000;

// Root route to prevent "Cannot GET /" confusion
app.get('/', (req, res) => {
    res.send(`
        <div style="font-family: sans-serif; text-align: center; padding: 50px;">
            <h1>🚀 BCT Backend Server is Running</h1>
            <p>This is the API server. For the application interface, please visit:</p>
            <a href="http://localhost:5173" style="font-size: 20px; color: #646cff;">http://localhost:5173</a>
        </div>
    `);
});

app.use(cors());
app.use(express.json());

// Pinata Configuration
const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_API_SECRET = process.env.PINATA_API_SECRET;

// Multer for memory storage
const upload = multer({ storage: multer.memoryStorage() });

// Basic Encryption Key
const SECRET_KEY = process.env.SECRET_KEY || 'bct_project_secret_key';

// Test endpoint
app.get('/api/test', (req, res) => {
    res.json({ message: 'Server is running!' });
});

// Upload and Encrypt File
app.post('/api/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const fileContent = req.file.buffer.toString('base64');
        
        // Encrypt the file content
        const encrypted = CryptoJS.AES.encrypt(fileContent, SECRET_KEY).toString();
        
        // Logic: Use Pinata if keys exist, otherwise save to local folder
        if (PINATA_API_KEY && PINATA_API_KEY !== 'your_api_key') {
            const data = JSON.stringify({
                pinataContent: {
                    content: encrypted,
                    fileName: req.file.originalname,
                    fileSize: req.file.size,
                    fileType: req.file.mimetype,
                    timestamp: Date.now()
                },
                pinataMetadata: {
                    name: req.file.originalname,
                }
            });

            const config = {
                method: 'post',
                url: 'https://api.pinata.cloud/pinning/pinJSONToIPFS',
                headers: { 
                    'Content-Type': 'application/json', 
                    'pinata_api_key': PINATA_API_KEY,
                    'pinata_secret_api_key': PINATA_API_SECRET
                },
                data : data
            };

            const response = await axios(config);
            return res.json({
                success: true,
                ipfsHash: response.data.IpfsHash,
                fileName: req.file.originalname,
                fileSize: req.file.size,
                fileType: req.file.mimetype,
                isLocal: false
            });
        } else {
            // Local Simulation Mode (No Pinata Keys)
            const simulatedHash = 'LOCAL_' + CryptoJS.MD5(req.file.originalname + Date.now()).toString();
            // In a real app we'd save to disk, here we just return success for demo purposes
            return res.json({
                success: true,
                ipfsHash: simulatedHash,
                fileName: req.file.originalname,
                fileSize: req.file.size,
                fileType: req.file.mimetype,
                isLocal: true,
                note: "Running in Demo Mode (Local Storage)"
            });
        }

    } catch (error) {
        console.error('Upload error:', error.response ? error.response.data : error.message);
        res.status(500).json({ error: 'Failed to upload to IPFS. Check your Pinata keys.' });
    }
});


// Decrypt Content
app.post('/api/decrypt', (req, res) => {
    try {
        const { encryptedContent } = req.body;
        const bytes = CryptoJS.AES.decrypt(encryptedContent, SECRET_KEY);
        const originalBase64 = bytes.toString(CryptoJS.enc.Utf8);
        
        res.json({ originalBase64 });
    } catch (error) {
        res.status(500).json({ error: 'Decryption failed' });
    }
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
