# Kohaku Railgun Sparse Array Bug

Investigation and documentation of a critical bug in `@kohaku-eth/railgun` affecting Sepolia testnet.

## Status

- **Issue**: https://github.com/ethereum/kohaku/issues/34
- **Reported**: Jan 24, 2026
- **Upstream fix**: Not yet available

## Problem Summary

The Kohaku library fails when Railgun contracts use non-zero starting tree indices. On Sepolia, the contract started with tree index 1 (skipping tree 0), creating sparse arrays that the library cannot handle.

## Test Results

| Operation | Result | Error |
|-----------|--------|-------|
| Shield | ✅ Works | - |
| Balance | ❌ Crash | `merkletree.nullifiers` is undefined |
| Transfer | ❌ Fail | "insufficient value in unspent notes" |
| Unshield | ❌ Fail | ZK proof `ERROR: 4` - Assert Failed |

## Root Cause

Sepolia Railgun contract returns `treeNumber = 1`:

```javascript
const contract = new ethers.Contract(RAILGUN_ADDRESS, ['function treeNumber() view returns (uint256)'], provider);
await contract.treeNumber(); // Returns: 1
```

This creates a sparse cache:
```json
{
  "merkleTrees": [null, {"tree": [...], "nullifiers": [...]}],
  "endBlock": 10106752
}
```

The library assumes sequential tree indices starting at 0.

## Affected Code

| File | Function | Issue |
|------|----------|-------|
| `balance.ts` | `makeGetBalance()` | No null check on `getTrees()[i]` |
| `notes.ts` | `makeGetNotes()` | No null check on notebooks/trees |
| `sync.ts` | `createRpcSync()` | Iterates without null check |
| `storage.ts` | `serializeMerkleTrees()` | Uses `push()`, breaks sparse indices |
| `storage.ts` | `loadCachedMerkleTrees()` | No null entry handling |

## Required Fixes

### 1. Add null checks to iterations

```javascript
// Before
for (const tree of getTrees()) {
  await tree.rebuildSparseTree();
}

// After
for (const tree of getTrees()) {
  if (!tree) continue;
  await tree.rebuildSparseTree();
}
```

### 2. Preserve sparse array indices

```javascript
// Before
for (const tree of trees) {
  merkleTrees.push({...});
}

// After
for (let i = 0; i < trees.length; i++) {
  if (!trees[i]) {
    merkleTrees[i] = null;
    continue;
  }
  merkleTrees[i] = {...};
}
```

### 3. Handle null in balance/notes

```javascript
// Before
const balance = await notebooks[i]!.getBalance(getTrees()[i]!, tokenData);

// After
const tree = getTrees()[i];
if (!tree || !notebooks[i]) continue;
const balance = await notebooks[i]!.getBalance(tree, tokenData);
```

## Why External Workarounds Fail

Attempted workaround via custom storage layer in `kohaku.js`:
- Storage layer only affects load/save, not runtime iteration
- Tree numbers are embedded in cryptographic proofs (can't renumber)
- Library creates new sparse arrays during sync

The fix must be applied to the library source code.

## Current State

- 0.01 ETH shielded on Sepolia (tx: `0x63d5e9172d8e1f4ca329d794f71356d73bbb21c4013c296b75f1c95063b28a2b`)
- Funds inaccessible until library is patched
- Cache files contain valid data

## Options

1. **Wait for upstream fix** - Monitor issue #34
2. **Patch locally** - Edit `dist/index.js` (~10 line changes)
3. **Submit PR** - Contribute fix to Kohaku repo

## Files in This Repo

- `SPARSE_ARRAY_BUG.md` - This document
- `UNDERSTANDING_THE_BUG.md` - Layman explanation of the issue
- `kohaku.js` - Integration script (shield/transfer/unshield)
- `railgun-cache.json` - Merkle tree cache (gitignored)
- `account-cache.json` - Account notebooks (gitignored)
