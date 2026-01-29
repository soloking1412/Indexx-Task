// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/proxy/Clones.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./Escrow.sol";
import "./interfaces/IEscrow.sol";

contract EscrowFactory is Ownable {
    using Clones for address;

    address public implementation;
    address public defaultArbitrator;

    address[] public allEscrows;
    mapping(address => address[]) public clientEscrows;
    mapping(address => address[]) public freelancerEscrows;

    event EscrowCreated(
        address indexed escrowAddress,
        address indexed client,
        address indexed freelancer,
        uint256 totalAmount
    );
    event ImplementationUpdated(address oldImpl, address newImpl);
    event DefaultArbitratorUpdated(address oldArb, address newArb);

    constructor(address _defaultArbitrator) Ownable(msg.sender) {
        require(_defaultArbitrator != address(0), "Invalid arbitrator");
        implementation = address(new Escrow());
        defaultArbitrator = _defaultArbitrator;
    }

    function createEscrow(
        address _freelancer,
        uint256[] calldata _milestoneAmounts,
        uint256[] calldata _milestoneDeadlines,
        string[] calldata _milestoneDescriptions
    ) external returns (address) {
        return
            _createEscrow(
                _freelancer,
                defaultArbitrator,
                _milestoneAmounts,
                _milestoneDeadlines,
                _milestoneDescriptions
            );
    }

    function createEscrowWithArbitrator(
        address _freelancer,
        address _arbitrator,
        uint256[] calldata _milestoneAmounts,
        uint256[] calldata _milestoneDeadlines,
        string[] calldata _milestoneDescriptions
    ) external returns (address) {
        return
            _createEscrow(
                _freelancer,
                _arbitrator,
                _milestoneAmounts,
                _milestoneDeadlines,
                _milestoneDescriptions
            );
    }

    function _createEscrow(
        address _freelancer,
        address _arbitrator,
        uint256[] calldata _milestoneAmounts,
        uint256[] calldata _milestoneDeadlines,
        string[] calldata _milestoneDescriptions
    ) private returns (address) {
        address clone = implementation.clone();

        IEscrow(clone).initialize(
            msg.sender,
            _freelancer,
            _arbitrator,
            _milestoneAmounts,
            _milestoneDeadlines,
            _milestoneDescriptions
        );

        allEscrows.push(clone);
        clientEscrows[msg.sender].push(clone);
        freelancerEscrows[_freelancer].push(clone);

        uint256 total;
        for (uint256 i = 0; i < _milestoneAmounts.length; i++) {
            total += _milestoneAmounts[i];
        }

        emit EscrowCreated(clone, msg.sender, _freelancer, total);
        return clone;
    }

    function updateImplementation(address _newImpl) external onlyOwner {
        require(_newImpl != address(0), "Invalid address");
        emit ImplementationUpdated(implementation, _newImpl);
        implementation = _newImpl;
    }

    function updateDefaultArbitrator(address _newArb) external onlyOwner {
        require(_newArb != address(0), "Invalid address");
        emit DefaultArbitratorUpdated(defaultArbitrator, _newArb);
        defaultArbitrator = _newArb;
    }

    function getEscrowCount() external view returns (uint256) {
        return allEscrows.length;
    }

    function getClientEscrows(
        address client
    ) external view returns (address[] memory) {
        return clientEscrows[client];
    }

    function getFreelancerEscrows(
        address freelancer
    ) external view returns (address[] memory) {
        return freelancerEscrows[freelancer];
    }

    function getAllEscrows() external view returns (address[] memory) {
        return allEscrows;
    }
}
