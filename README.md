# Railgun Integration

Private transaction integration using the Kohaku Railgun SDK on Sepolia testnet.

## Setup

```bash
bun install
```

Create a `.env` file:
```
MNEMONIC=your twelve word mnemonic phrase here
RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
```

## Usage

```bash
# Check private balance
bun kohaku.js balance

# Shield ETH (move from public to private)
bun kohaku.js shield 0.1

# Private transfer (0zk -> 0zk)
bun kohaku.js transfer 0.01 0zkRecipientAddress

# Unshield (move from private to public)
bun kohaku.js unshield 0.01 0xPublicAddress
```

## Bug Fixes

This repo includes local fixes to the `@kohaku-eth/railgun` library for sparse array handling issues. See [KOHAKU_BUGFIXES.md](./KOHAKU_BUGFIXES.md) for details.

## Cache Files

The following cache files are created and gitignored:
- `railgun-cache.json` - Merkle tree state
- `account-cache.json` - Account notebooks (decrypted notes)
