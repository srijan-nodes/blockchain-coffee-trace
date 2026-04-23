# Batch-Aware Quality Returns System

## Overview

A blockchain-based quality control system for coffee supply chains that enables brewers to rate coffee quality and request returns if consistent quality issues are detected. The system uses batch aggregation and roaster approval gates to prevent abuse while capturing systematic roast defects.

## Key Features

### 1. Quality Ratings (0-10 Scale)
- Brewers rate each lot after brewing
- Scores: 0-2 (poor), 3-6 (average), 7-10 (excellent)
- One rating per brewer per lot (prevents vote stacking)

### 2. Automatic Return Eligibility
- Tracks distinct brewers rating below 3/10
- When 5+ brewers report poor quality → lot becomes return-eligible
- Smart contract automatically detects threshold

### 3. Batch-Level Alerts
- Groups lots by roasting batch (roastBatchId)
- Tracks return-eligible lots per batch
- When 5+ lots in batch are return-eligible → batch flagged
- Notifies farmers of systematic roasting issues

### 4. Roaster Approval Gate
- Return requests reviewed by lot owner (roaster)
- Roaster can approve/deny based on business rules
- Prevents automated abuse of return system

### 5. Anti-Abuse Protections
- **One Rating Per Person Per Lot** - Can't vote multiple times
- **Distinct Brewer Counting** - Needs 5 different people, not 5 from same person
- **Roaster Approval** - Human review required
- **Batch Aggregation** - Needs 5+ lots to trigger batch alert (ignores isolated issues)

## Smart Contract

### Data Structures

```solidity
struct Lot {
  string id;
  uint256 quantity;
  address owner;
  string metadataCID;
  string roastBatchId;              // NEW: Batch tracking
  uint256 createdAt;
  bool returnEligible;              // NEW: Can be returned
  bool returnApprovedByRoaster;     // NEW: Roaster approved
}

struct Rating {
  address brewer;
  uint8 score;                      // 0-10
  uint256 timestamp;
}

struct ReturnRequest {
  address requester;
  bool approved;
  uint256 timestamp;
}
```

### Key Functions

#### Writing Functions
```solidity
// Create lot with batch ID
createLot(string id, uint256 quantity, string cid, string roastBatchId)

// Brewer submits rating
submitRating(string lotId, uint8 score)
  → Auto-checks: if 5+ low ratings, sets returnEligible = true
  → Emits: LotReturnEligible event (if triggered)
  → Checks: if 5+ return-eligible in batch, emits BatchReturnEligible

// Brewer requests return
requestReturn(string lotId)
  → Requires: user must have rated this lot
  → Requires: lotId.returnEligible must be true
  → Records: return request for roaster review

// Roaster approves return
approveReturn(string lotId)
  → Requires: caller must own the lot
  → Sets: returnApprovedByRoaster = true
```

#### Reading Functions
```solidity
// Get lot info (includes batch, return status)
getLot(string id) → (id, quantity, owner, metadata, batchId, createdAt, returnEligible, returnApproved)

// Get specific brewer's rating
getRating(string lotId, address brewer) → uint8 score

// Get all lots in a batch
getBatchLots(string batchId) → string[] lotIds

// Get all return requests for a lot
getReturnRequests(string lotId) → ReturnRequest[]

// Get all distinct brewers who rated a lot
getLotBrewers(string lotId) → address[] brewers
```

### Events

```solidity
event RatingSubmitted(string indexed lotId, address indexed brewer, uint8 score, uint256 timestamp);
event LotReturnEligible(string indexed lotId, string indexed batchId, uint256 brewerCount);
event BatchReturnEligible(string indexed batchId, uint256 returnEligibleCount);
event ReturnRequested(string indexed lotId, address indexed requester, uint256 timestamp);
event ReturnApproved(string indexed lotId, address indexed roaster, uint256 timestamp);
```

### Constants

```solidity
uint8 constant LOW_RATING_THRESHOLD = 3;        // < 3 is "low"
uint256 constant REQUIRED_LOW_RATINGS = 5;      // 5 distinct brewers
uint256 constant REQUIRED_RETURNS_FOR_BATCH = 5; // 5 return-eligible lots
```

## Frontend

### Rating Page (`/rating`)

**Features:**
- Load any lot by ID
- Submit 0-10 rating with visual feedback
- Request return if return-eligible
- View all return requests
- Display batch ID and return status
- Clean, intuitive UI

**User Flow:**
```
1. Enter lot ID → Load lot
2. View lot details (owner, batch, return status)
3. Rate 0-10 → Submit
4. If return-eligible → Request return button appears
5. Roaster approves/denies
```

### Updated Components

- **Farmer.tsx** - Added `roastBatchId` field when creating lots
- **Brewer.tsx** - Integrated rating submission
- **Dashboard.tsx** - Added link to Rating page (⭐ Rating button)

## Usage Example

### Workflow: Poor Quality Batch

**Setup:**
```
1. Farmer Alice creates FARM-2024
2. Roaster Bob transfers → ROAST-2024 (batch: "BATCH-2024")
3. Bob roasts 10 lots, all in BATCH-2024
```

**Quality Detection:**
```
1. Brewer 1 rates ROAST-2024: 2/10 ❌
2. Brewer 2 rates ROAST-2024: 1/10 ❌
3. Brewer 3 rates ROAST-2024: 2/10 ❌
4. Brewer 4 rates ROAST-2024: 2/10 ❌
5. Brewer 5 rates ROAST-2024: 2/10 ❌
   ✅ LotReturnEligible event emitted
   ✅ returnEligible = true
```

**Return Process:**
```
6. Brewer 5 requests return
7. Bob (roaster) reviews and approves
8. 4 more lots from BATCH-2024 hit 5 low ratings
   ✅ BatchReturnEligible event emitted
   ✅ Alice (farmer) notified
```

**Resolution:**
```
9. Alice sees batch quality report
10. Offers credit or re-roasting
11. Problem resolved ✓
```

## Deployment

### Prerequisites
- Hardhat development environment
- Updated CoffeeTraceability.sol with rating functions
- Frontend with Rating.tsx component

### Steps

1. **Deploy Contract**
   ```bash
   npx hardhat run scripts/deploy.js --network localhost
   ```

2. **Update ABI**
   - Copy new contract ABI to `frontend/src/contract.ts`
   - Update CONTRACT_ADDRESS if changed

3. **Start Frontend**
   ```bash
   cd frontend
   npm run dev
   ```

4. **Test Workflow**
   - Create lot with batchId
   - Submit ratings
   - Verify return eligibility
   - Test roaster approval

## Design Rationale

### Why 5 Brewers?
- Single brewer could be mistaken or have different preferences
- 5 brewers ensures consensus (real quality problem)
- High enough to prevent coordinated attacks
- Low enough to catch legitimate defects quickly

### Why Batch Aggregation?
- Individual lot return is business transaction
- Batch alert is quality signal to farmer
- If many lots are bad → systematic roasting issue
- Helps farmer identify roaster problems early

### Why Roaster Approval?
- Return requests could be abused for refunds
- Roaster knows business context (customer expectations, batch history)
- Prevents automatic system from being gamed
- Human judgment catches edge cases

### Why One Rating Per Person?
- Prevents single person from manipulating system
- Ensures diverse feedback
- Makes voting resistant to Sybil attacks

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────┐
│ Farmer Creates Harvest Lot                              │
│ (FARM-2024, quantity=1000, batchId="BATCH-2024")        │
└────────────────┬────────────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────────────┐
│ Roaster Receives & Roasts                               │
│ (Creates ROAST-2024 with inherited batchId="BATCH-2024")│
└────────────────┬────────────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────────────┐
│ Brewers Receive & Brew                                  │
│ (Create BREW-001, BREW-002, etc.)                       │
└────────────────┬────────────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────────────┐
│ Brewer Rates Quality (0-10)                             │
│ submitRating(ROAST-2024, 2)                             │
└────────────────┬────────────────────────────────────────┘
                 │
    ┌────────────┼────────────┐
    ↓            ↓            ↓
  < 5 Ratings  5 Ratings    5+ Ratings
                             │
                             ↓
                 ┌──────────────────────────────┐
                 │ LotReturnEligible = true     │
                 │ (Event: LotReturnEligible)   │
                 └──────────┬───────────────────┘
                            │
                            ↓
                 ┌──────────────────────────────┐
                 │ Brewer Requests Return       │
                 │ requestReturn(ROAST-2024)    │
                 └──────────┬───────────────────┘
                            │
                            ↓
                 ┌──────────────────────────────┐
                 │ Roaster Reviews & Approves   │
                 │ approveReturn(ROAST-2024)    │
                 └──────────┬───────────────────┘
                            │
    ┌───────────────────────┼───────────────────────┐
    ↓                       ↓                       ↓
Individual      Batch Alert if           Return
Return          5+ Eligible              Approved
Processing      in Batch
                     │
                     ↓
            Farmer Gets Notification
            (Batch Quality Report)
```

## Future Enhancements

1. **Roaster Approval Dashboard** - Review and approve returns
2. **Farmer Batch Dashboard** - View batch alerts and quality reports
3. **Automated Return Processing** - Credits or re-roasting options
4. **Reputation Scoring** - Track roaster/farmer quality history
5. **Dispute Resolution** - Arbiter for contested returns
6. **Quality Analytics** - Trends, patterns, predictive alerts

## Testing

### Manual Test Scenario

1. Start Hardhat with contracts deployed
2. Create farmer lot: `FARM-TEST-001`, quantity=100, batchId="BATCH-TEST"
3. Transfer to roaster: `ROAST-TEST-001`, inherited batch
4. Transfer to 5 brewers: `BREW-TEST-{1-5}`
5. Each brewer rates ROAST-TEST-001: 2/10
6. Verify: LotReturnEligible event emitted
7. First brewer requests return
8. Roaster approves
9. Verify returnApprovedByRoaster = true

### Contract Tests (Hardhat)

```javascript
// Test rating submission
// Test return eligibility trigger
// Test batch alert trigger
// Test anti-abuse (one rating per person)
// Test roaster approval
// Test event emissions
```

## References

- **CoffeeTraceability.sol** - Main smart contract with rating functions
- **Rating.tsx** - Frontend component for quality control
- **Farmer.tsx** - Lot creation with batchId
- **Brewer.tsx** - Rating submission integration
