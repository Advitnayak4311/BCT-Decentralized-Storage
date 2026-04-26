// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract DecentralizedStorage {
    struct File {
        string fileHash;
        string fileName;
        string fileSize;
        string fileType;
        uint256 timestamp;
        address owner;
    }

    mapping(address => File[]) private userFiles;
    mapping(string => bool) private fileExists;

    event FileUploaded(
        string indexed fileHash,
        string fileName,
        address indexed owner,
        uint256 timestamp
    );

    // Upload a new file
    function uploadFile(
        string memory _fileHash,
        string memory _fileName,
        string memory _fileSize,
        string memory _fileType
    ) public {
        require(bytes(_fileHash).length > 0, "Invalid file hash");
        require(bytes(_fileName).length > 0, "Invalid file name");

        require(!fileExists[_fileHash], "File already exists"); // Duplicate file detection

        File memory newFile = File({
            fileHash: _fileHash,
            fileName: _fileName,
            fileSize: _fileSize,
            fileType: _fileType,
            timestamp: block.timestamp,
            owner: msg.sender
        });

        userFiles[msg.sender].push(newFile);
        fileExists[_fileHash] = true;

        emit FileUploaded(_fileHash, _fileName, msg.sender, block.timestamp);
    }

    // Retrieve user's files
    function getUserFiles() public view returns (File[] memory) {
        return userFiles[msg.sender];
    }

    // Verify file integrity (Check if hash exists)
    function verifyFile(string memory _fileHash) public view returns (bool) {
        return fileExists[_fileHash];
    }
}
