// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract CoffeeTraceability {

  struct Lot {
    string id;
    uint256 quantity;
    address owner;
    string metadataCID;
    string roastBatchId;
    uint256 createdAt;
    bool returnEligible;
    bool returnApprovedByRoaster;
  }

  struct Brew {
    address brewer;
    string cid;
    uint256 createdAt;
  }

  struct Rating {
    address brewer;
    uint8 score; // 0-10 points
    uint256 timestamp;
  }

  struct ReturnRequest {
    string lotId;
    address requester;
    uint256 timestamp;
    bool approved;
  }

  mapping(string => Lot) public lots;
  mapping(string => string[]) public parents;
  mapping(string => string[]) public children;
  mapping(string => Brew[]) public brews;
  
  // Rating tracking: lotId => brewer => rating score
  mapping(string => mapping(address => uint8)) public ratings;
  // Track distinct brewers who rated each lot
  mapping(string => address[]) public lotBrewers;
  // Track which brewers already rated a lot (to avoid double counting)
  mapping(string => mapping(address => bool)) public brewerRatedLot;
  
  // Batch-level tracking: roastBatchId => array of lot IDs in that batch
  mapping(string => string[]) public batchLots;
  // Batch-level tracking: roastBatchId => count of lots with >=5 low ratings
  mapping(string => uint256) public batchLowRatingLotCount;
  // Return requests: lotId => array of return requests
  mapping(string => ReturnRequest[]) public returnRequests;

  // Thresholds
  uint8 constant LOW_RATING_THRESHOLD = 3; // ratings < 3 are "low"
  uint8 constant REQUIRED_LOW_RATINGS = 5; // 5+ distinct brewers with low ratings triggers eligibility
  uint8 constant REQUIRED_RETURNS_FOR_BATCH = 5; // 5+ return-eligible lots triggers batch return

  event LotCreated(
    string indexed id,
    uint256 quantity,
    address owner,
    string roastBatchId
  );

  event LotTransferred(
    string indexed parent,
    string indexed child,
    uint256 quantity,
    address newOwner
  );

  event BrewLogged(
    string indexed lotId,
    address brewer
  );

  event RatingSubmitted(
    string indexed lotId,
    address indexed brewer,
    uint8 score
  );

  event LotReturnEligible(
    string indexed lotId,
    string indexed roastBatchId,
    uint256 lowRatingCount
  );

  event BatchReturnEligible(
    string indexed roastBatchId,
    uint256 affectedLotCount
  );

  event ReturnRequested(
    string indexed lotId,
    address indexed requester
  );

  event ReturnApproved(
    string indexed lotId,
    address indexed roaster
  );

  function createLot(
    string memory id,
    uint256 quantity,
    string memory cid,
    string memory roastBatchId
  ) public {
    require(lots[id].createdAt == 0, "lot exists");

    lots[id] = Lot({
      id: id,
      quantity: quantity,
      owner: msg.sender,
      metadataCID: cid,
      roastBatchId: roastBatchId,
      createdAt: block.timestamp,
      returnEligible: false,
      returnApprovedByRoaster: false
    });

    // Track lot in batch
    batchLots[roastBatchId].push(id);

    emit LotCreated(id, quantity, msg.sender, roastBatchId);
  }

  function transferLot(
    string memory parentId,
    string memory childId,
    uint256 quantity,
    address newOwner,
    string memory cid
  ) public {
    require(lots[parentId].createdAt != 0, "parent missing");
    require(lots[parentId].owner == msg.sender, "not owner");
    require(lots[parentId].quantity >= quantity, "not enough quantity");

    lots[parentId].quantity -= quantity;

    // Child inherits parent's roastBatchId
    string memory parentBatchId = lots[parentId].roastBatchId;

    lots[childId] = Lot({
      id: childId,
      quantity: quantity,
      owner: newOwner,
      metadataCID: cid,
      roastBatchId: parentBatchId,
      createdAt: block.timestamp,
      returnEligible: false,
      returnApprovedByRoaster: false
    });

    parents[childId].push(parentId);
    children[parentId].push(childId);

    // Track in batch
    batchLots[parentBatchId].push(childId);

    emit LotTransferred(parentId, childId, quantity, newOwner);
  }

  function logBrew(
    string memory lotId,
    string memory cid
  ) public {
    require(lots[lotId].createdAt != 0, "lot missing");
    require(lots[lotId].owner == msg.sender, "not owner");

    brews[lotId].push(Brew({
      brewer: msg.sender,
      cid: cid,
      createdAt: block.timestamp
    }));

    emit BrewLogged(lotId, msg.sender);
  }

  // Submit a rating for a lot (0-10 points)
  function submitRating(
    string memory lotId,
    uint8 score
  ) public {
    require(lots[lotId].createdAt != 0, "lot missing");
    require(score <= 10, "score must be 0-10");

    // Allow only one rating per brewer per lot
    require(!brewerRatedLot[lotId][msg.sender], "already rated");

    // Record the rating
    ratings[lotId][msg.sender] = score;
    brewerRatedLot[lotId][msg.sender] = true;

    // Track distinct brewer
    if (ratings[lotId][msg.sender] == 0 && score > 0) {
      lotBrewers[lotId].push(msg.sender);
    }

    emit RatingSubmitted(lotId, msg.sender, score);

    // Check if this low rating triggers return eligibility
    if (score < LOW_RATING_THRESHOLD) {
      _checkAndTriggerReturnEligibility(lotId);
    }
  }

  // Internal: Check if lot should become return-eligible
  function _checkAndTriggerReturnEligibility(string memory lotId) internal {
    if (lots[lotId].returnEligible) return; // Already eligible

    // Count distinct brewers with low ratings
    uint256 lowRatingCount = 0;
    address[] memory brewersToCheck = lotBrewers[lotId];

    for (uint256 i = 0; i < brewersToCheck.length; i++) {
      if (ratings[lotId][brewersToCheck[i]] < LOW_RATING_THRESHOLD) {
        lowRatingCount++;
      }
    }

    // If 5+ distinct brewers gave low ratings, mark as return-eligible
    if (lowRatingCount >= REQUIRED_LOW_RATINGS) {
      lots[lotId].returnEligible = true;
      emit LotReturnEligible(lotId, lots[lotId].roastBatchId, lowRatingCount);

      // Check batch-level eligibility
      _checkBatchReturnEligibility(lots[lotId].roastBatchId);
    }
  }

  // Internal: Check if batch should become fully return-eligible
  function _checkBatchReturnEligibility(string memory batchId) internal {
    // Count return-eligible lots in this batch
    uint256 eligibleCount = 0;
    string[] memory lotsInBatch = batchLots[batchId];

    for (uint256 i = 0; i < lotsInBatch.length; i++) {
      if (lots[lotsInBatch[i]].returnEligible) {
        eligibleCount++;
      }
    }

    if (eligibleCount >= REQUIRED_RETURNS_FOR_BATCH) {
      emit BatchReturnEligible(batchId, eligibleCount);
    }
  }

  // Request a return of a lot (available if returnEligible)
  function requestReturn(string memory lotId) public {
    require(lots[lotId].createdAt != 0, "lot missing");
    require(lots[lotId].returnEligible, "not eligible for return");
    require(!lots[lotId].returnApprovedByRoaster, "already approved");

    // Any brewer who rated this lot can request return
    require(brewerRatedLot[lotId][msg.sender], "you must rate to request return");

    returnRequests[lotId].push(ReturnRequest({
      lotId: lotId,
      requester: msg.sender,
      timestamp: block.timestamp,
      approved: false
    }));

    emit ReturnRequested(lotId, msg.sender);
  }

  // Roaster approves return of a lot
  function approveReturn(string memory lotId) public {
    require(lots[lotId].createdAt != 0, "lot missing");
    require(lots[lotId].owner == msg.sender, "only roaster can approve");
    require(lots[lotId].returnEligible, "not eligible for return");

    lots[lotId].returnApprovedByRoaster = true;
    emit ReturnApproved(lotId, msg.sender);
  }

  // View functions
  function getLot(
    string memory id
  ) public view returns(
    string memory,
    uint256,
    address,
    string memory,
    string memory,
    uint256,
    bool,
    bool
  ) {
    Lot memory l = lots[id];
    require(l.createdAt != 0, "lot not found");

    return (
      l.id,
      l.quantity,
      l.owner,
      l.metadataCID,
      l.roastBatchId,
      l.createdAt,
      l.returnEligible,
      l.returnApprovedByRoaster
    );
  }

  function getParents(string memory id) public view returns(string[] memory) {
    return parents[id];
  }

  function getChildren(string memory id) public view returns(string[] memory) {
    return children[id];
  }

  function getBrews(string memory id) public view returns(Brew[] memory) {
    return brews[id];
  }

  function getRating(string memory lotId, address brewer) public view returns(uint8) {
    return ratings[lotId][brewer];
  }

  function getBatchLots(string memory batchId) public view returns(string[] memory) {
    return batchLots[batchId];
  }

  function getReturnRequests(string memory lotId) public view returns(ReturnRequest[] memory) {
    return returnRequests[lotId];
  }

  function getLotBrewers(string memory lotId) public view returns(address[] memory) {
    return lotBrewers[lotId];
  }

}