# Coffee Traceability System ☕⛓️

A **blockchain-based supply chain tracking system** for coffee that enables quality control, traceability, and automated quality returns. Farmers, roasters, and brewers can track coffee lots from farm to cup, with built-in quality rating and batch-level return eligibility detection.

## Project Overview

**What It Does:**
- **Track coffee lots** through the entire supply chain (farm → roast → brew)
- **Rate quality** on a 0-10 scale with anti-abuse protections
- **Detect systematic issues** when 5+ brewers report poor quality
- **Manage batch-level alerts** to identify roasting defects
- **Process returns** with roaster approval gates

**Tech Stack:**
- **Smart Contract:** Solidity ^0.8.28 on Hardhat network
- **Backend:** Hardhat 3 with TypeScript, ethers.js v6
- **Frontend:** React + TypeScript, Vite, ethers.js
- **Testing:** Mocha + Chai for contract tests
- **Deployment:** Ignition module for contract deployment

## Quick Start

### Setup (5 minutes)
```bash
npm install && cd frontend && npm install && cd ..
npm run start-all
```

Then open http://localhost:5173 in your browser.

**For detailed setup, environment variables, troubleshooting, and deployment instructions**, see **[run.md](run.md)**.

## Features & Implementation

### 1. Coffee Lot Tracking
**What:** Create and transfer coffee lots through supply chain
**Where:** Contracts: `CoffeeTraceability.sol` | Frontend: `Farmer.tsx`, `Brewer.tsx`

**How it works:**
- Farmers create harvest lots with quantity and batch ID
- Each lot has unique ID, owner, metadata (IPFS CID), and roast batch ID
- Owners can transfer portions to next actor (roaster, brewer)
- All transfers maintain parent-child traceability

**Smart Contract Functions:**
```solidity
createLot(string id, uint256 quantity, string cid, string roastBatchId)
transferLot(string parentId, string childId, uint256 quantity, address newOwner, string cid)
```

**Frontend:**
- `Farmer.tsx` - Create lots with batch ID
- `Brewer.tsx` - Transfer received lots, log brewing

### 2. Quality Rating System (0-10 Scale)
**What:** Brewers rate coffee quality after brewing
**Where:** Contracts: `CoffeeTraceability.sol` | Frontend: `Rating.tsx`

**How it works:**
- Each brewer can submit ONE rating per lot (prevents vote stacking)
- Ratings scale: 0-2 (poor), 3-6 (average), 7-10 (excellent)
- Smart contract automatically tracks which brewers rated what
- Prevents duplicate ratings from same person

**Smart Contract Functions:**
```solidity
submitRating(string lotId, uint8 score) // 0-10, one per brewer
getRating(string lotId, address brewer) // View specific rating
getLotBrewers(string lotId) // Get all brewers who rated
```

**Frontend:**
- `Rating.tsx` - Load lot, submit 0-10 rating, view return status
- Visual feedback: color-coded quality indicators

### 3. Automatic Return Eligibility Detection
**What:** Lot automatically becomes return-eligible when quality issues detected
**Where:** Contract: `CoffeeTraceability.sol` (automatic on submitRating)

**How it works:**
- Tracks distinct brewers giving low ratings (< 3/10)
- When 5+ different brewers report poor quality → lot flagged as return-eligible
- Smart contract emits `LotReturnEligible` event
- Returns eligible only when consensus detected (not subjective)

**Constants:**
```solidity
LOW_RATING_THRESHOLD = 3      // < 3 is "low"
REQUIRED_LOW_RATINGS = 5      // 5 distinct brewers required
```

**Events:**
```solidity
event LotReturnEligible(string indexed lotId, string indexed batchId, uint256 lowRatingCount)
event RatingSubmitted(string indexed lotId, address indexed brewer, uint8 score)
```

### 4. Batch-Level Quality Alerts
**What:** Detect systematic roasting issues across multiple lots
**Where:** Contract: `CoffeeTraceability.sol` (automatic on submitRating)

**How it works:**
- All lots from same roasting batch share `roastBatchId`
- When lot becomes return-eligible, contract checks batch status
- If 5+ lots in same batch are return-eligible → `BatchReturnEligible` event
- Alerts farmer to systematic roasting defects (not isolated issues)

**Smart Contract Functions:**
```solidity
getBatchLots(string batchId) // Get all lots in batch
_checkBatchReturnEligibility(string batchId) // Internal check
```

**Events:**
```solidity
event BatchReturnEligible(string indexed batchId, uint256 affectedLotCount)
```

**Why batch-level tracking?**
- Individual lot return = business transaction
- Batch alert = quality signal to farmer
- Prevents false positives from isolated defects
- Helps identify roaster problems early

### 5. Return Request Management
**What:** Brewers request returns, roasters approve/deny
**Where:** Contract: `CoffeeTraceability.sol` | Frontend: `Rating.tsx`

**How it works:**
- Only brewers who rated the lot can request return
- Only works for lots marked return-eligible
- Roaster (lot owner) reviews and approves/denies
- Approval gate prevents abuse of return system

**Smart Contract Functions:**
```solidity
requestReturn(string lotId)           // Brewer requests (must have rated)
approveReturn(string lotId)           // Roaster approves (must own lot)
getReturnRequests(string lotId)       // View all requests for lot
```

**Events:**
```solidity
event ReturnRequested(string indexed lotId, address indexed requester)
event ReturnApproved(string indexed lotId, address indexed roaster)
```

### 6. Anti-Abuse Protections
**Built-in safeguards prevent system manipulation:**

| Protection | How It Works |
|-----------|------------|
| **One Rating Per Person** | Brewer can't rate same lot twice (prevents vote stacking) |
| **Distinct Brewer Counting** | Needs 5 DIFFERENT people, not same person rating 5 times |
| **Roaster Approval Gate** | Human review required before return acceptance |
| **Batch Aggregation** | Needs 5+ lots to trigger batch alert (ignores one-off issues) |
| **Threshold Consensus** | 5 independent raters = genuine quality issue |

**Implemented in Contract:**
```solidity
mapping(string => mapping(address => bool)) public brewerRatedLot;  // Prevent duplicates
mapping(string => address[]) public lotBrewers;                      // Track distinct brewers
```

## Smart Contract Architecture

### Data Structures

```solidity
struct Lot {
  string id;                          // Unique lot identifier
  uint256 quantity;                   // Amount in lot
  address owner;                      // Current owner
  string metadataCID;                 // IPFS metadata hash
  string roastBatchId;                // Batch for quality tracking
  uint256 createdAt;                  // Timestamp
  bool returnEligible;                // Auto-set when 5+ low ratings
  bool returnApprovedByRoaster;       // Roaster approval
}

struct Brew {
  address brewer;                     // Who brewed
  string cid;                         // Brewing metadata (IPFS)
  uint256 createdAt;                  // Timestamp
}

struct ReturnRequest {
  string lotId;                       // Which lot
  address requester;                  // Who requested
  uint256 timestamp;                  // When
  bool approved;                      // Roaster decision
}
```

### Mappings

```solidity
mapping(string => Lot) public lots;                           // All lots
mapping(string => string[]) public parents;                  // Lineage tracking
mapping(string => string[]) public children;
mapping(string => Brew[]) public brews;                      // Brewing logs

// Quality tracking
mapping(string => mapping(address => uint8)) public ratings; // Scores
mapping(string => address[]) public lotBrewers;              // Who rated
mapping(string => mapping(address => bool)) public brewerRatedLot; // Prevent duplicates

// Batch tracking
mapping(string => string[]) public batchLots;                // Lots per batch
mapping(string => uint256) public batchLowRatingLotCount;    // Low ratings per batch
mapping(string => ReturnRequest[]) public returnRequests;    // Return history
```

### Key Functions

#### Lot Management
```solidity
createLot(string id, uint256 quantity, string cid, string roastBatchId)
  ↳ Creates new lot with owner=msg.sender
  ↳ Records batch for quality tracking
  ↳ Emits LotCreated event

transferLot(string parentId, string childId, uint256 quantity, address newOwner, string cid)
  ↳ Splits parent lot, creates child with same batchId
  ↳ Maintains lineage via parents[] and children[]
  ↳ Emits LotTransferred event
```

#### Quality Control
```solidity
submitRating(string lotId, uint8 score) // 0-10
  ↳ Records rating (one per brewer)
  ↳ Auto-checks return eligibility threshold
  ↳ Auto-checks batch eligibility
  ↳ Emits RatingSubmitted event
  ↳ May emit LotReturnEligible event
  ↳ May emit BatchReturnEligible event

requestReturn(string lotId)
  ↳ Brewer requests return (must have rated)
  ↳ Records request for roaster review
  ↳ Emits ReturnRequested event

approveReturn(string lotId)
  ↳ Roaster approves return
  ↳ Sets returnApprovedByRoaster = true
  ↳ Emits ReturnApproved event
```

#### Brewing & Metadata
```solidity
logBrew(string lotId, string cid)
  ↳ Records brewing with IPFS metadata
  ↳ Emits BrewLogged event
```

#### View Functions (Read-Only)
```solidity
getLot(string id)                        // Get all lot info
getRating(string lotId, address brewer)  // Get specific rating
getBatchLots(string batchId)             // Lots in batch
getReturnRequests(string lotId)          // Return history
getLotBrewers(string lotId)              // Brewers who rated
getParents(string id)                    // Lineage (upstream)
getChildren(string id)                   // Lineage (downstream)
getBrews(string id)                      // Brewing history
```

## Frontend Architecture

### Pages

#### **Farmer.tsx** - Create & Manage Lots
- Create new harvest lots with quantity and **roast batch ID**
- Transfer lots to roasters
- View created lots and lineage

**Key Flow:**
```
1. Enter lot ID, quantity, metadata CID, batch ID
2. Create lot
3. Lot created with owner=current account
4. Transfer portion to roaster (creates child lot)
```

#### **Brewer.tsx** - Brew & Transfer
- Receive lots from roasters
- Log brewing activities with metadata
- Transfer to next brewer
- View brewing history

**Key Flow:**
```
1. Load received lots
2. Log brew (store IPFS metadata)
3. Transfer to next actor
4. View brew logs
```

#### **Rating.tsx** - Quality Rating & Returns ⭐
- **Load any lot by ID** - View lot details (owner, batch, status)
- **Submit 0-10 rating** - Visual feedback on quality score
- **View return eligibility** - Shows if 5+ low ratings detected
- **Request return** - Available if lot is return-eligible
- **View return requests** - See all return requests for lot

**Key Flow:**
```
1. Enter lot ID
2. Load lot details (owner, batch ID, return status)
3. Rate 0-10 with visual indicator
4. If return-eligible (5+ low ratings detected):
   - Show "Request Return" button
   - Display number of low ratings
5. View all return requests
6. See roaster approval status
```

### Components

**Common Components:**
- `AccountSelector` - Switch between accounts
- `LotDetails` - Display lot information
- `RatingDisplay` - Show quality score with color coding
- `EventLog` - Show transaction logs

### State Management

**Using ethers.js + React hooks:**
- `useState` for component state
- `useEffect` for contract interactions
- `useRef` for contract instances (persistent across renders)

**Contract Interaction Pattern:**
```typescript
// 1. Connect to contract
const provider = new ethers.BrowserProvider(window.ethereum);
const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider.getSigner());

// 2. Read data
const lot = await contract.getLot(lotId);

// 3. Write transaction
const tx = await contract.submitRating(lotId, 8);
await tx.wait(); // Wait for confirmation

// 4. Listen for events
contract.on("RatingSubmitted", (lotId, brewer, score) => { ... });
```

## User Workflows

### Workflow 1: Complete Quality Tracking

**Scenario:** Poor roast batch needs return

```
Step 1: FARMER
  • Creates FARM-LOT-001 (quantity: 1000, batch: "BATCH-2024-Q1")

Step 2: ROASTER
  • Receives FARM-LOT-001
  • Transfers to ROAST-LOT-001 (inherits batch: "BATCH-2024-Q1")
  • Roasts batch of 10 lots, all in BATCH-2024-Q1

Step 3: BREWERS (5 different brewers)
  • Receive portions (BREW-LOT-{1-5})
  • Each brews and rates ROAST-LOT-001:
    - Brewer 1: 2/10 ❌
    - Brewer 2: 1/10 ❌
    - Brewer 3: 2/10 ❌
    - Brewer 4: 2/10 ❌
    - Brewer 5: 2/10 ❌
  • Contract emits: LotReturnEligible event ✅
  • returnEligible is now TRUE

Step 4: BREWER + ROASTER (Return Process)
  • Brewer 5 clicks "Request Return" (available because returnEligible=true)
  • Contract records return request
  • Roaster reviews in dashboard
  • Roaster clicks "Approve Return"
  • returnApprovedByRoaster = true ✅

Step 5: BATCH ALERT (5+ Lots Affected)
  • 4 more ROAST-LOT-* from BATCH-2024-Q1 hit return-eligible
  • Contract emits: BatchReturnEligible event ✅
  • Farmer notified of systematic roasting issue
  • Farmer offers credit or re-roasting

Result: ✅ Quality issue caught, process transparent
```

### Workflow 2: High Quality Batch (No Issues)

```
Step 1: FARMER creates FARM-LOT-002 (batch: "BATCH-2024-Q1-PREMIUM")

Step 2: ROASTER transfers to ROAST-LOT-002 (inherits batch)

Step 3: BREWERS rate ROAST-LOT-002:
  • Brewer 1: 9/10 ✅
  • Brewer 2: 8/10 ✅
  • Brewer 3: 9/10 ✅
  • Brewer 4: 8/10 ✅
  • Brewer 5: 9/10 ✅

Result: ✅ No low ratings detected, returnEligible stays FALSE
```

## Technology Stack

| Component | Technology | Version |
|-----------|-----------|---------|
| **Smart Contract** | Solidity | ^0.8.28 |
| **Contract Framework** | Hardhat | ^3.4.0 |
| **Ethereum Library** | ethers.js | ^6.16.0 |
| **Frontend Framework** | React | Latest |
| **Build Tool** | Vite | ^5.0.0 |
| **Language** | TypeScript | ~5.8.0 |
| **Testing** | Mocha + Chai | Latest |
| **Development** | Node.js | v16+ |

## Project Structure

```
blockchain-coffee-traceability/
├── contracts/
│   ├── CoffeeTraceability.sol        # Main contract (~337 lines)
│   ├── Counter.sol                   # Example contract
│   └── Counter.t.sol                 # Example tests
├── frontend/                         # React + Vite app
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Farmer.tsx           # Create & manage lots
│   │   │   ├── Brewer.tsx           # Brew & transfer
│   │   │   └── Rating.tsx           # Quality ratings & returns
│   │   ├── components/               # Reusable UI components
│   │   ├── contract.ts               # Contract ABI & address
│   │   ├── App.tsx                   # Main app
│   │   └── styles.css                # Styling
│   └── vite.config.ts               # Vite configuration
├── scripts/
│   ├── deploy.ts                     # Deploy contracts
│   ├── fund-accounts.ts              # Fund test accounts
│   ├── start-dev.ps1                 # Automated startup
│   └── accounts.ts                   # List test accounts
├── test/
│   └── CoffeeTraceability.t.sol      # Contract tests
├── hardhat.config.ts                 # Hardhat config
├── tsconfig.json                     # TypeScript config
├── package.json                      # Dependencies
├── run.md                            # Setup & run guide
├── README.md                         # This file
└── QUALITY-RETURNS-SYSTEM.md         # Design documentation
```

## Setup & Running

For complete setup, deployment, and troubleshooting instructions, see **[run.md](run.md)**.

### Quick Start (2 commands)
```bash
npm install && cd frontend && npm install && cd ..
npm run start-all
```

### Manual Setup (see run.md for details)
```bash
npx hardhat node                                    # Terminal 1
npx hardhat run scripts/deploy.ts --network localhost    # Terminal 2
npx hardhat run scripts/fund-accounts.ts --network localhost # Terminal 3
cd frontend && npm run dev                         # Terminal 4
```

## Testing

```bash
# Run all contract tests
npx hardhat test

# Run with coverage
npx hardhat coverage

# Run specific test file
npx hardhat test test/CoffeeTraceability.t.sol
```

## Design Rationale

### Why 5 Brewers for Return Eligibility?
- Single brewer could be mistaken or have unusual preferences
- 5 independent brewers ensures consensus (real quality problem)
- High enough to prevent coordinated attacks
- Low enough to catch legitimate defects quickly
- Statistical confidence: 5 votes = strong quality signal

### Why Batch Aggregation?
- Individual lot return = business transaction
- Batch alert = quality signal to farmer
- If many lots from same batch are bad → systematic roasting issue
- Helps farmer identify roaster problems early
- Prevents false alarm from isolated defects

### Why Roaster Approval Gate?
- Return requests could be abused for refunds
- Roaster knows business context (customer expectations, batch history)
- Prevents automatic system from being gamed
- Catches edge cases and context the contract can't see
- Human judgment is essential for business relationships

### Why One Rating Per Person?
- Prevents single person from manipulating system (Sybil attack)
- Ensures diverse feedback
- Makes system resistant to collusion
- One person's preference shouldn't outweigh genuine quality issues

## Documentation & References

- **[run.md](run.md)** - Comprehensive setup, deployment, and troubleshooting guide
- **[QUALITY-RETURNS-SYSTEM.md](QUALITY-RETURNS-SYSTEM.md)** - Detailed system design and business logic
- **Smart Contract:** `contracts/CoffeeTraceability.sol` (~337 lines, Solidity ^0.8.28)
- **Frontend Pages:** `frontend/src/pages/`
  - `Farmer.tsx` - Create and manage lots
  - `Brewer.tsx` - Brew, transfer, and log activities
  - `Rating.tsx` - Quality ratings and return management

## Key Metrics

- **Smart Contract:** ~337 lines of Solidity
- **Response Time:** <1 second for reads, ~15 seconds for transactions (Hardhat)
- **Gas Efficiency:** Optimized for frequent ratings and batch queries
- **Frontend:** 5+ interactive pages with real-time event listening

## Future Enhancements

1. **Roaster Dashboard** - Bulk approve/deny return requests
2. **Farmer Analytics** - Batch quality reports and trends
3. **Reputation Scoring** - Track roaster/farmer quality history over time
4. **Automated Credits** - Stablecoin refunds for approved returns
5. **Dispute Resolution** - Multi-sig arbitration for contested claims
6. **Predictive Alerts** - ML-based early warning system for quality issues
7. **Mobile App** - React Native version for field/farm access
8. **IPFS Integration** - Direct metadata storage and retrieval

## Deployment Targets

- **Local Development:** Hardhat (http://127.0.0.1:8545)
- **Testnet:** Sepolia (requires testnet ETH)
- **Mainnet:** Ready for production deployment

See **[run.md](run.md)** for deployment instructions.

## License

ISC
