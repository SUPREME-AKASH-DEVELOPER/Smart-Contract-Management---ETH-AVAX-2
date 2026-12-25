// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title Proof that a report card is the one a school issued
/// @notice Stores a fingerprint of each card, never a name or a mark. What goes on a public chain stays there for good.
contract AcademicRecords {
    struct Seal {
        address school;
        uint64 sealedAt;
        uint64 cancelledAt;
    }

    /// @notice Decides which schools may seal cards. Set once, when the contract is created.
    address public immutable registrar;
    mapping(address => bool) public isSchool;
    mapping(bytes32 => Seal) private seals;

    event SchoolChanged(address indexed school, bool allowed);
    event Sealed(bytes32 indexed card, address indexed school);
    event Cancelled(bytes32 indexed card, address indexed by);

    error NotRegistrar();
    error NotASchool();
    error NotYourCard();
    error EmptyCard();
    error AlreadySealed();
    error NeverSealed();
    error AlreadyCancelled();

    constructor() {
        registrar = msg.sender;
        isSchool[msg.sender] = true;
        emit SchoolChanged(msg.sender, true);
    }

    /// @notice Lets a school seal cards, or stops it. Cards it already sealed stay as they are.
    function setSchool(address school, bool allowed) external {
        if (msg.sender != registrar) revert NotRegistrar();
        isSchool[school] = allowed;
        emit SchoolChanged(school, allowed);
    }

    /// @param card The keccak256 fingerprint of the whole card, including its secret number
    function seal(bytes32 card) external {
        if (!isSchool[msg.sender]) revert NotASchool();
        if (card == bytes32(0)) revert EmptyCard();
        if (seals[card].sealedAt != 0) revert AlreadySealed();
        seals[card] = Seal(msg.sender, uint64(block.timestamp), 0);
        emit Sealed(card, msg.sender);
    }

    /// @notice Withdraws a card, for example one with a mistake in it. This can't be undone.
    function cancel(bytes32 card) external {
        Seal storage s = seals[card];
        if (s.sealedAt == 0) revert NeverSealed();
        if (msg.sender != s.school && msg.sender != registrar) revert NotYourCard();
        if (s.cancelledAt != 0) revert AlreadyCancelled();
        s.cancelledAt = uint64(block.timestamp);
        emit Cancelled(card, msg.sender);
    }

    /// @return school Who sealed it, or the zero address if nobody did
    /// @return sealedAt When, in seconds since 1970, or 0
    /// @return cancelledAt When it was withdrawn, or 0
    function check(bytes32 card) external view returns (address school, uint64 sealedAt, uint64 cancelledAt) {
        Seal memory s = seals[card];
        return (s.school, s.sealedAt, s.cancelledAt);
    }
}
