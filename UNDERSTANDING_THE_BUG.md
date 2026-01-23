# Understanding the Kohaku Sparse Array Bug

A simple explanation of what's broken and why.

## What is Railgun?

Railgun is a privacy system for Ethereum. It lets you:
1. **Shield** - Move ETH from your public wallet into a private "vault"
2. **Transfer** - Send privately to another person (no one can see)
3. **Unshield** - Move ETH back to a public wallet

Think of it like putting cash into a private safe, passing notes inside the safe, then taking cash out.

## What is a Merkle Tree?

Railgun stores all private transactions in a data structure called a **Merkle Tree**. 

Imagine a family tree, but for transactions:
```
        Root (single hash)
       /              \
    Hash1            Hash2
   /    \           /    \
 Tx1    Tx2       Tx3    Tx4
```

The "root" is like a fingerprint of all transactions. To prove you own funds, you show a path from your transaction up to the root.

## The Problem: Numbered Boxes

Railgun creates numbered "boxes" (trees) to store transactions:

```
Box 0: [transactions...]
Box 1: [transactions...]
Box 2: [transactions...]
```

On Sepolia testnet, **Box 0 was never used**. They started with Box 1:

```
Box 0: EMPTY (null)
Box 1: [your shielded ETH is here]
```

## What the Code Does Wrong

The Kohaku library loops through all boxes like this:

```javascript
for (const box of boxes) {
  box.countMoney();  // CRASH! Box 0 is null!
}
```

It assumes every box exists. When it hits the empty Box 0, it crashes.

## Real Example from the Code

**balance.ts** - Checking your private balance:
```javascript
for (let i = 0; i < getTrees().length; i++) {
  const balance = await notebooks[i].getBalance(getTrees()[i], token);
  //                                            ^^^^^^^^^^^^
  //                              getTrees()[0] is null → CRASH
}
```

**Error you see:**
```
TypeError: undefined is not an object (evaluating 'merkletree.nullifiers')
```

## Why Unshield Fails Differently

Unshield gets further but fails at proof generation:

1. It finds your notes in Box 1 ✓
2. It builds a "proof path" through the tree
3. The proof path has holes (nulls) because of sparse arrays
4. The ZK circuit says "this math doesn't add up" → **Assert Failed**

```
pathElements: [
  null,  ← should be a hash
  null,  ← should be a hash  
  "0x1234...",
  ...
]
```

## Why We Can't Fix It From Outside

We tried wrapping the storage layer in `kohaku.js`:

```javascript
// Our attempted fix
function createFixedStorageLayer(filePath) {
  return {
    load() {
      // Fix the array when loading...
    }
  };
}
```

**Why it doesn't work:**

1. The bug isn't just in loading/saving - it's in the loops throughout the code
2. The tree number (0, 1, 2...) is used in cryptographic proofs - we can't renumber
3. New syncs create new sparse arrays in memory

It's like trying to fix a car's engine by only touching the gas cap.

## The Actual Fix Needed

Add null checks in about 5 places:

```javascript
// Before (crashes)
for (const tree of getTrees()) {
  tree.doSomething();
}

// After (works)
for (const tree of getTrees()) {
  if (!tree) continue;  // Skip empty boxes
  tree.doSomething();
}
```

## Current Situation

| What | Status |
|------|--------|
| Your 0.01 ETH | Shielded successfully, sitting in Box 1 |
| Checking balance | Crashes on null Box 0 |
| Transfer/Unshield | Fails because proof has holes |
| The fix | Requires editing the library code |

## Options

1. **Patch the library** - Edit ~10 lines in the compiled code
2. **Wait for upstream** - Hope maintainers fix it
3. **Use different library** - Find alternative Railgun SDK

## Why This Bug Exists

The developers probably tested on a network where Box 0 existed. Sepolia's Railgun contract was deployed differently, skipping Box 0. Edge case not handled.

## TL;DR

- Railgun uses numbered boxes (0, 1, 2...) to store transactions
- Sepolia skipped Box 0, started at Box 1
- Code assumes all boxes exist
- Code crashes when it tries to open the empty Box 0
- Your money is safe in Box 1, but the code can't reach it without crashing
