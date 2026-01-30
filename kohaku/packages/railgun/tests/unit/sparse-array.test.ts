import { describe, it, expect } from 'vitest';
import { loadCachedMerkleTrees, serializeMerkleTrees } from '../../src/indexer/storage';
import { MerkleTree } from '../../src/railgun/logic/logic/merkletree';

describe('Sparse Array Handling', () => {
    it('should preserve indices when tree 0 is null', async () => {
        // Create a sparse array like Sepolia: [undefined, tree1]
        const tree1 = await MerkleTree.createTree(1);

        // Add some test leaves
        const testLeaf = new Uint8Array(32).fill(1);
        tree1.insertLeaves([testLeaf], 0);
        await tree1.rebuildSparseTree();

        const sparseArray: (MerkleTree | undefined)[] = [];
        sparseArray[0] = undefined;  // tree 0 is null (filled/skipped)
        sparseArray[1] = tree1;       // tree 1 exists

        // Serialize
        const serialized = serializeMerkleTrees(sparseArray);

        // Verify serialization preserves indices
        expect(serialized.length).toBe(2);
        expect(serialized[0]).toBeNull();
        expect(serialized[1]).not.toBeNull();
        expect(serialized[1]?.tree).toBeDefined();

        // Deserialize
        const deserialized = await loadCachedMerkleTrees(serialized);

        // Verify deserialization preserves indices
        expect(deserialized.length).toBe(2);
        expect(deserialized[0]).toBeUndefined();
        expect(deserialized[1]).toBeDefined();
        expect(deserialized[1]?.treeNumber).toBe(1);

        // Verify tree data is preserved
        expect(deserialized[1]?.tree[0][0]).toEqual(testLeaf);
    });

    it('should handle iteration over sparse arrays correctly', async () => {
        const tree1 = await MerkleTree.createTree(1);
        const sparseArray: (MerkleTree | undefined)[] = [undefined, tree1];

        // Simulate what balance.ts does
        let iterationCount = 0;
        for (let i = 0; i < sparseArray.length; i++) {
            const tree = sparseArray[i];
            if (!tree) continue;
            iterationCount++;
            expect(tree.treeNumber).toBe(1);
        }

        expect(iterationCount).toBe(1);
    });
});
