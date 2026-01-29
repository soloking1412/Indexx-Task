// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "../libraries/EscrowTypes.sol";

interface IEscrow {
    event DealCreated(
        address indexed client,
        address indexed freelancer,
        uint256 totalAmount
    );
    event DealFunded(address indexed client, uint256 amount);
    event DealAccepted(address indexed freelancer, uint256 timestamp);
    event DealCancelled(address indexed cancelledBy, uint256 refundAmount);
    event DealCompleted(uint256 timestamp);

    event MilestoneSubmitted(uint256 indexed milestoneIndex, uint256 timestamp);
    event MilestoneApproved(uint256 indexed milestoneIndex, uint256 amount);
    event MilestoneDisputed(
        uint256 indexed milestoneIndex,
        address indexed disputedBy
    );
    event DisputeResolved(
        uint256 indexed milestoneIndex,
        bool releasedToFreelancer,
        uint256 amount
    );

    function initialize(
        address _client,
        address _freelancer,
        address _arbitrator,
        uint256[] calldata _milestoneAmounts,
        uint256[] calldata _milestoneDeadlines,
        string[] calldata _milestoneDescriptions
    ) external;

    function deposit() external payable;

    function accept() external;

    function cancel() external;

    function submitMilestone(uint256 milestoneIndex) external;

    function approveMilestone(uint256 milestoneIndex) external;

    function disputeMilestone(uint256 milestoneIndex) external;

    function resolveDispute(
        uint256 milestoneIndex,
        bool releaseToFreelancer
    ) external;

    function getDeal() external view returns (EscrowTypes.Deal memory);

    function getMilestone(
        uint256 index
    ) external view returns (EscrowTypes.Milestone memory);

    function getMilestoneCount() external view returns (uint256);

    function getBalance() external view returns (uint256);
}
