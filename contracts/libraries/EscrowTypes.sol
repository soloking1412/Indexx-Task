// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

library EscrowTypes {
    enum DealStatus {
        CREATED,
        FUNDED,
        ACTIVE,
        DISPUTED,
        COMPLETED,
        CANCELLED
    }

    enum MilestoneStatus {
        PENDING,
        SUBMITTED,
        APPROVED,
        DISPUTED,
        REFUNDED
    }

    struct Milestone {
        uint256 amount;
        uint256 deadline;
        MilestoneStatus status;
        string description;
    }

    struct Deal {
        address client;
        address freelancer;
        address arbitrator;
        uint256 totalAmount;
        uint256 releasedAmount;
        uint256 refundedAmount;
        uint256 createdAt;
        uint256 acceptedAt;
        DealStatus status;
    }
}
