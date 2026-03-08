// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title MedicalRecords
 * @dev Tamper-proof medical records on blockchain
 * @notice DOST-DOCTOR Healthcare Platform
 */
contract MedicalRecords {
    struct Record {
        string ipfsHash;
        address patient;
        uint256 timestamp;
        bool exists;
    }

    mapping(bytes32 => Record) public records;
    mapping(address => bytes32[]) public patientRecords;
    mapping(bytes32 => mapping(address => bool)) public doctorAccess;

    event RecordAdded(bytes32 indexed recordId, address indexed patient, string ipfsHash, uint256 timestamp);
    event AccessGranted(bytes32 indexed recordId, address indexed doctor);
    event AccessRevoked(bytes32 indexed recordId, address indexed doctor);

    modifier onlyPatient(bytes32 recordId) {
        require(records[recordId].patient == msg.sender, "Not record owner");
        _;
    }

    function addMedicalRecord(string memory ipfsHash) external returns (bytes32) {
        bytes32 recordId = keccak256(abi.encodePacked(msg.sender, ipfsHash, block.timestamp));
        
        records[recordId] = Record({
            ipfsHash: ipfsHash,
            patient: msg.sender,
            timestamp: block.timestamp,
            exists: true
        });

        patientRecords[msg.sender].push(recordId);

        emit RecordAdded(recordId, msg.sender, ipfsHash, block.timestamp);
        return recordId;
    }

    function verifyRecord(bytes32 recordId) external view returns (bool exists, string memory ipfsHash, address patient, uint256 timestamp) {
        Record memory record = records[recordId];
        return (record.exists, record.ipfsHash, record.patient, record.timestamp);
    }

    function grantDoctorAccess(bytes32 recordId, address doctor) external onlyPatient(recordId) {
        doctorAccess[recordId][doctor] = true;
        emit AccessGranted(recordId, doctor);
    }

    function revokeDoctorAccess(bytes32 recordId, address doctor) external onlyPatient(recordId) {
        doctorAccess[recordId][doctor] = false;
        emit AccessRevoked(recordId, doctor);
    }

    function hasAccess(bytes32 recordId, address doctor) external view returns (bool) {
        return doctorAccess[recordId][doctor] || records[recordId].patient == doctor;
    }

    function getPatientRecords(address patient) external view returns (bytes32[] memory) {
        return patientRecords[patient];
    }
}
