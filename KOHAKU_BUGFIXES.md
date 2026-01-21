# Kohaku Library Bug Fixes

This document describes bugs found in `@kohaku-eth/railgun` and the fixes applied locally in `kohaku/packages/railgun/dist/index.js`.

## Root Cause

The Kohaku library uses **sparse arrays** for merkle trees. When shield events occur, trees are created at specific indices (e.g., `trees[1]`) leaving earlier indices undefined. This causes crashes when iterating over these arrays.

## Bugs Fixed

### 1. Sync Loop Crashes on Undefined Trees

**Location:** `sync.ts` (lines ~140, ~153 in dist)

**Problem:**
```javascript
for (const tree of getTrees()) {
  await tree.rebuildSparseTree(); // crashes if tree is undefined
}
```

**Fix:**
```javascript
for (const tree of getTrees()) {
  if (tree) {
    await tree.rebuildSparseTree();
  }
}
```

### 2. Serialization Crashes on Null Leaves

**Location:** `storage.ts` - `serializeMerkleTrees()`

**Problem:**
```javascript
tree.tree.map((level) => level.map((leaf) => ByteUtils.hexlify(leaf, true)))
// crashes when leaf is null
```

**Fix:**
```javascript
tree.tree.map((level) => level.map((leaf) => leaf ? ByteUtils.hexlify(leaf, true) : null))
```

### 3. Deserialization Crashes on Null Hex Strings

**Location:** `storage.ts` - `loadCachedMerkleTrees()`

**Problem:**
```javascript
merkleTree.tree = cachedTrees[i].tree.map((level) => level.map(hexStringToArray));
// crashes when hex string is null
```

**Fix:**
```javascript
merkleTree.tree = cachedTrees[i].tree.map((level) => level.map((hex) => hex ? hexStringToArray(hex) : null));
```

### 4. Serialization Breaks Index Mapping

**Location:** `storage.ts` - `serializeMerkleTrees()`

**Problem:**
Using `push()` to add trees compacts the array, breaking the index mapping between trees and notebooks:
```javascript
for (const tree of trees) {
  merkleTrees.push({...}); // trees[1] becomes merkleTrees[0]
}
```

**Fix:** Use indexed assignment to preserve sparse array positions:
```javascript
for (let i = 0; i < trees.length; i++) {
  const tree = trees[i];
  if (tree) {
    merkleTrees[i] = {...};
  } else {
    merkleTrees[i] = null;
  }
}
```

### 5. Loading Doesn't Handle Null Tree Entries

**Location:** `storage.ts` - `loadCachedMerkleTrees()`

**Problem:**
```javascript
for (let i = 0; i < cachedTrees.length; i++) {
  const merkleTree = await MerkleTree.createTree(i);
  merkleTree.tree = cachedTrees[i].tree.map(...); // crashes if cachedTrees[i] is null
}
```

**Fix:**
```javascript
for (let i = 0; i < cachedTrees.length; i++) {
  if (!cachedTrees[i]) {
    trees[i] = undefined;
    continue;
  }
  // ... rest of loading
}
```

### 6. getBalance Passes Undefined Tree

**Location:** `balance.ts` - `makeGetBalance()`

**Problem:**
```javascript
for (let i = 0; i < getTrees().length; i++) {
  const balance = await notebooks[i].getBalance(getTrees()[i], tokenData);
  // crashes if getTrees()[i] is undefined
}
```

**Fix:**
```javascript
for (let i = 0; i < getTrees().length; i++) {
  const tree = getTrees()[i];
  if (!tree) continue;
  // ... rest of balance logic
}
```

## Additional Issue: Missing Account Storage

The `createRailgunAccount()` function accepts a `storage` parameter for persisting account notebooks, but it's easy to miss. Without it, notes are lost between sessions.

**Required configuration:**
```javascript
const accountStorage = createFileStorageLayer('./account-cache.json');

const account = await createRailgunAccount({
  credential: {...},
  indexer,
  storage: accountStorage, // Required for persistence!
});
```

## Recommendation

These fixes should be contributed upstream to the Kohaku repository. The core issue is inconsistent handling of sparse arrays throughout the codebase.
