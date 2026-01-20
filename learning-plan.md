# Railgun Integration Learning Plan

## Goal
Understand the Railgun privacy system by writing working code, explaining each part as we go.

## Approach
**Hands-on first** - Write code, run it, see what happens, understand why.

---

## Phase 1: Engine Initialization

### Step 1.1: Minimal Engine Setup
Write `railgun.ts` with:
1. Create LevelDB instance
2. Create stub callbacks (artifactGetter, quickSync, validators)
3. Call `RailgunEngine.initForWallet()`
4. Print success message

Run with `bun railgun.ts` - expect it to initialize (even with stubs).

### Step 1.2: Add Network Config
1. Create `PollingJsonRpcProvider` with Sepolia RPC
2. Call `engine.loadNetwork()` with contract addresses
3. Run again - see it connect to network

**Contract addresses:** Get from Railgun docs or hardcode known Sepolia addresses

---

## Phase 2: Wallet Creation

### Step 2.1: Generate Mnemonic & Create Wallet
1. Use `Mnemonic.generate(256)` for 24 words
2. Call `engine.createWalletFromMnemonic()`
3. Print both addresses:
   - `wallet.getAddress()` → 0zk... (Railgun private)
   - `Mnemonic.to0xAddress()` → 0x... (Ethereum public)

Run and see both addresses printed.

### Step 2.2: Understand the Difference
- **0x address**: Public, used for gas fees, visible on-chain
- **0zk address**: Private, used for shielded transfers, derived from viewing/spending keys

---

## Phase 3: Query Contract State (Task 1 - Architecture)

### Step 3.1: Read Railgun Contract with ethers
1. Create ethers Contract instance for Railgun proxy
2. Query public state (merkle root, tree count)
3. Print what's visible on-chain vs what's private

This shows why off-chain engine is needed - on-chain data is encrypted.

---

## Phase 4: Shielding (Task 2) - Future

When ready to shield:
1. Use `TransactionBatch` to build shield transaction
2. Call contract's shield function with ERC20 approval
3. Watch engine decrypt the commitment into a "Note"

---

## Phase 5: Transfers (Task 3) - Future

When ready to transfer:
1. Use `TransactionBatch.addOutput()` for recipient
2. Generate zk-SNARK proof with `batch.generateTransactions()`
3. Submit proof on-chain

---

## Reference
- `/home/xzat/personal/engine/DEVELOPER_GUIDE.md` - SDK decision guide

## Verification
After each phase, run `bun railgun.ts` and confirm output.

---

# My Notes

## Phase 1 Notes


## Phase 2 Notes


## Phase 3 Notes


## Questions


## Things I Learned

