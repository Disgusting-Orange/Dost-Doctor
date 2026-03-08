// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title ConsultationPayment
 * @dev Blockchain-based payment system for medical consultations
 * @notice DOST-DOCTOR Healthcare Platform
 */
contract ConsultationPayment {
    struct Payment {
        address patient;
        address doctor;
        uint256 amount;
        uint256 timestamp;
        bool verified;
        string appointmentId;
    }

    mapping(bytes32 => Payment) public payments;
    mapping(address => bytes32[]) public patientPayments;
    mapping(address => bytes32[]) public doctorPayments;

    event PaymentCreated(bytes32 indexed paymentId, address indexed patient, address indexed doctor, uint256 amount);
    event PaymentVerified(bytes32 indexed paymentId);

    function createPayment(address doctor, string memory appointmentId) external payable returns (bytes32) {
        require(msg.value > 0, "Payment amount must be greater than 0");
        
        bytes32 paymentId = keccak256(abi.encodePacked(msg.sender, doctor, msg.value, block.timestamp));
        
        payments[paymentId] = Payment({
            patient: msg.sender,
            doctor: doctor,
            amount: msg.value,
            timestamp: block.timestamp,
            verified: true,
            appointmentId: appointmentId
        });

        patientPayments[msg.sender].push(paymentId);
        doctorPayments[doctor].push(paymentId);

        // Transfer payment to doctor
        payable(doctor).transfer(msg.value);

        emit PaymentCreated(paymentId, msg.sender, doctor, msg.value);
        emit PaymentVerified(paymentId);

        return paymentId;
    }

    function verifyPayment(bytes32 paymentId) external view returns (
        address patient, address doctor, uint256 amount, uint256 timestamp, bool verified
    ) {
        Payment memory payment = payments[paymentId];
        return (payment.patient, payment.doctor, payment.amount, payment.timestamp, payment.verified);
    }

    function getTransactionHistory(address user) external view returns (bytes32[] memory sent, bytes32[] memory received) {
        return (patientPayments[user], doctorPayments[user]);
    }
}
