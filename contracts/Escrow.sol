// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./interfaces/IEscrow.sol";
import "./libraries/EscrowTypes.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract Escrow is IEscrow, ReentrancyGuard {
    EscrowTypes.Deal private deal;
    EscrowTypes.Milestone[] private milestones;

    bool private initialized;
    uint256 private activeDisputes;

    modifier onlyClient() {
        require(msg.sender == deal.client, "Not client");
        _;
    }

    modifier onlyFreelancer() {
        require(msg.sender == deal.freelancer, "Not freelancer");
        _;
    }

    modifier onlyArbitrator() {
        require(msg.sender == deal.arbitrator, "Not arbitrator");
        _;
    }

    modifier onlyParty() {
        require(
            msg.sender == deal.client || msg.sender == deal.freelancer,
            "Not a party"
        );
        _;
    }

    modifier inStatus(EscrowTypes.DealStatus _status) {
        require(deal.status == _status, "Invalid deal status");
        _;
    }

    modifier validMilestone(uint256 index) {
        require(index < milestones.length, "Invalid milestone");
        _;
    }

    function initialize(
        address _client,
        address _freelancer,
        address _arbitrator,
        uint256[] calldata _milestoneAmounts,
        uint256[] calldata _milestoneDeadlines,
        string[] calldata _milestoneDescriptions
    ) external override {
        require(!initialized, "Already initialized");
        require(
            _client != address(0) && _freelancer != address(0),
            "Invalid addresses"
        );
        require(_client != _freelancer, "Client cannot be freelancer");
        require(
            _arbitrator != _client && _arbitrator != _freelancer,
            "Invalid arbitrator"
        );
        require(_milestoneAmounts.length > 0, "No milestones");
        require(
            _milestoneAmounts.length == _milestoneDeadlines.length &&
                _milestoneAmounts.length == _milestoneDescriptions.length,
            "Array length mismatch"
        );

        uint256 total;
        for (uint256 i = 0; i < _milestoneAmounts.length; i++) {
            require(_milestoneAmounts[i] > 0, "Zero milestone amount");
            total += _milestoneAmounts[i];

            milestones.push(
                EscrowTypes.Milestone({
                    amount: _milestoneAmounts[i],
                    deadline: _milestoneDeadlines[i],
                    status: EscrowTypes.MilestoneStatus.PENDING,
                    description: _milestoneDescriptions[i]
                })
            );
        }

        deal = EscrowTypes.Deal({
            client: _client,
            freelancer: _freelancer,
            arbitrator: _arbitrator,
            totalAmount: total,
            releasedAmount: 0,
            refundedAmount: 0,
            createdAt: block.timestamp,
            acceptedAt: 0,
            status: EscrowTypes.DealStatus.CREATED
        });

        initialized = true;
        emit DealCreated(_client, _freelancer, total);
    }

    function deposit()
        external
        payable
        override
        onlyClient
        inStatus(EscrowTypes.DealStatus.CREATED)
    {
        require(msg.value == deal.totalAmount, "Incorrect deposit amount");
        deal.status = EscrowTypes.DealStatus.FUNDED;
        emit DealFunded(msg.sender, msg.value);
    }

    function accept()
        external
        override
        onlyFreelancer
        inStatus(EscrowTypes.DealStatus.FUNDED)
    {
        deal.status = EscrowTypes.DealStatus.ACTIVE;
        deal.acceptedAt = block.timestamp;
        emit DealAccepted(msg.sender, block.timestamp);
    }

    function cancel() external override onlyClient nonReentrant {
        require(
            deal.status == EscrowTypes.DealStatus.CREATED ||
                deal.status == EscrowTypes.DealStatus.FUNDED,
            "Cannot cancel active deal"
        );

        uint256 refund = address(this).balance;
        deal.status = EscrowTypes.DealStatus.CANCELLED;

        if (refund > 0) {
            deal.refundedAmount = refund;
            (bool success, ) = deal.client.call{value: refund}("");
            require(success, "Refund failed");
        }

        emit DealCancelled(msg.sender, refund);
    }

    function submitMilestone(
        uint256 milestoneIndex
    )
        external
        override
        onlyFreelancer
        inStatus(EscrowTypes.DealStatus.ACTIVE)
        validMilestone(milestoneIndex)
    {
        EscrowTypes.Milestone storage milestone = milestones[milestoneIndex];
        require(
            milestone.status == EscrowTypes.MilestoneStatus.PENDING,
            "Invalid milestone status"
        );

        milestone.status = EscrowTypes.MilestoneStatus.SUBMITTED;
        emit MilestoneSubmitted(milestoneIndex, block.timestamp);
    }

    function approveMilestone(
        uint256 milestoneIndex
    ) external override onlyClient nonReentrant validMilestone(milestoneIndex) {
        require(
            deal.status == EscrowTypes.DealStatus.ACTIVE ||
                deal.status == EscrowTypes.DealStatus.DISPUTED,
            "Invalid deal status"
        );

        EscrowTypes.Milestone storage milestone = milestones[milestoneIndex];
        require(
            milestone.status == EscrowTypes.MilestoneStatus.SUBMITTED,
            "Not submitted"
        );

        milestone.status = EscrowTypes.MilestoneStatus.APPROVED;
        deal.releasedAmount += milestone.amount;

        (bool success, ) = deal.freelancer.call{value: milestone.amount}("");
        require(success, "Payment failed");

        emit MilestoneApproved(milestoneIndex, milestone.amount);
        _checkCompletion();
    }

    function disputeMilestone(
        uint256 milestoneIndex
    ) external override onlyParty validMilestone(milestoneIndex) {
        require(
            deal.status == EscrowTypes.DealStatus.ACTIVE ||
                deal.status == EscrowTypes.DealStatus.DISPUTED,
            "Invalid deal status"
        );

        EscrowTypes.Milestone storage milestone = milestones[milestoneIndex];
        require(
            milestone.status == EscrowTypes.MilestoneStatus.PENDING ||
                milestone.status == EscrowTypes.MilestoneStatus.SUBMITTED,
            "Cannot dispute"
        );

        milestone.status = EscrowTypes.MilestoneStatus.DISPUTED;
        activeDisputes++;
        deal.status = EscrowTypes.DealStatus.DISPUTED;

        emit MilestoneDisputed(milestoneIndex, msg.sender);
    }

    function resolveDispute(
        uint256 milestoneIndex,
        bool releaseToFreelancer
    )
        external
        override
        onlyArbitrator
        nonReentrant
        validMilestone(milestoneIndex)
    {
        EscrowTypes.Milestone storage milestone = milestones[milestoneIndex];
        require(
            milestone.status == EscrowTypes.MilestoneStatus.DISPUTED,
            "Not disputed"
        );

        activeDisputes--;

        if (releaseToFreelancer) {
            milestone.status = EscrowTypes.MilestoneStatus.APPROVED;
            deal.releasedAmount += milestone.amount;
            (bool success, ) = deal.freelancer.call{value: milestone.amount}(
                ""
            );
            require(success, "Payment failed");
        } else {
            milestone.status = EscrowTypes.MilestoneStatus.REFUNDED;
            deal.refundedAmount += milestone.amount;
            (bool success, ) = deal.client.call{value: milestone.amount}("");
            require(success, "Refund failed");
        }

        emit DisputeResolved(
            milestoneIndex,
            releaseToFreelancer,
            milestone.amount
        );

        if (activeDisputes == 0 && deal.status == EscrowTypes.DealStatus.DISPUTED) {
            deal.status = EscrowTypes.DealStatus.ACTIVE;
        }

        _checkCompletion();
    }

    function _checkCompletion() private {
        for (uint256 i = 0; i < milestones.length; i++) {
            EscrowTypes.MilestoneStatus status = milestones[i].status;
            if (
                status == EscrowTypes.MilestoneStatus.PENDING ||
                status == EscrowTypes.MilestoneStatus.SUBMITTED ||
                status == EscrowTypes.MilestoneStatus.DISPUTED
            ) {
                return;
            }
        }
        deal.status = EscrowTypes.DealStatus.COMPLETED;
        emit DealCompleted(block.timestamp);
    }

    function getDeal()
        external
        view
        override
        returns (EscrowTypes.Deal memory)
    {
        return deal;
    }

    function getMilestone(
        uint256 index
    ) external view override returns (EscrowTypes.Milestone memory) {
        require(index < milestones.length, "Invalid index");
        return milestones[index];
    }

    function getMilestoneCount() external view override returns (uint256) {
        return milestones.length;
    }

    function getBalance() external view override returns (uint256) {
        return address(this).balance;
    }

    receive() external payable {
        revert("Use deposit()");
    }
}
