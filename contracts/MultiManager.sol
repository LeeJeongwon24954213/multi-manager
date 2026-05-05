// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract MultiManager {
    uint256 public rewardPerBlock;

    address[] public managers;
    mapping(address => bool) public isManager;
    mapping(address => bool) public hasConfirmed;
    uint256 public confirmCount;

    modifier onlyManager() {
        require(isManager[msg.sender], "You are not a manager");
        _;
    }

    modifier onlyAllConfirmed() {
        require(confirmCount == managers.length, "Not all confirmed yet");
        _;
    }

    constructor(address[] memory _managers) {
        require(_managers.length >= 3, "At least 3 managers required");

        for (uint256 i = 0; i < _managers.length; i++) {
            address mgr = _managers[i];
            require(mgr != address(0), "Zero address not allowed");
            require(!isManager[mgr], "Duplicate manager");

            managers.push(mgr);
            isManager[mgr] = true;
        }
    }

    function confirm() external onlyManager {
        require(!hasConfirmed[msg.sender], "Already confirmed");
        hasConfirmed[msg.sender] = true;
        confirmCount++;
    }

    function resetConfirmations() internal {
        for (uint256 i = 0; i < managers.length; i++) {
            hasConfirmed[managers[i]] = false;
        }
        confirmCount = 0;
    }

    function setRewardPerBlock(uint256 _amount) external onlyAllConfirmed {
        rewardPerBlock = _amount;
        resetConfirmations();
    }

    function getManagers() external view returns (address[] memory) {
        return managers;
    }

    function getManagerCount() external view returns (uint256) {
        return managers.length;
    }
}