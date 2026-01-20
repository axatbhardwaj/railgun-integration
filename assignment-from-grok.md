# Interview Prep: Railgun Privacy Integration with Kohaku

## Overview
This assignment challenges you to integrate the **Kohaku** privacy framework to enable wallet-native privacy using the Railgun protocol. Unlike direct Railgun integration, Kohaku acts as an orchestration layer, managing keys, stealth addresses, and proof generation.

The goal is to understand the step-by-step process of using Kohaku to shield assets, perform private transfers, and unshield funds.

## Core Concepts to Master
- **Kohaku Framework:** Modular privacy orchestration for wallets.
- **Stealth Addresses:** "One-time" addresses for transaction unlinkability.
- **Railgun Integration:** Using `@kohaku-eth/railgun` as the privacy provider.
- **Shielding & Unshielding:** The lifecycle of private assets.

---

## Prerequisites
- Node.js (v18+)
- `ethers.js`
- `@railgun-community/engine` (underlying engine)
- **`@kohaku-eth/railgun`** (Kohaku adapter)
- Ethereum Testnet ETH (Sepolia/Arbitrum)

---

## Task 1: Kohaku Initialization & Architecture
**Goal:** Initialize the Kohaku engine and configure the Railgun provider.

### Steps
1.  **Install Dependencies:** Install `@kohaku-eth/railgun` and `@kohaku-eth/core`.
2.  **Initialize Engine:** Set up the Kohaku engine instance.
3.  **Configure Provider:** Register the Railgun provider within Kohaku.
    *   *Hint:* Look for `Kohaku.registerProvider()` or similar patterns in the (hypothetical) SDK.
4.  **Wallet Connection:** Connect a standard Ethers.js signer to Kohaku to act as the "Shielding Source".

### Reflection Questions
- How does Kohaku's abstraction layer simplify the initialization compared to raw Railgun Engine setup?
- What role does the "Master Public Viewing Key" play in Kohaku's architecture?

---

## Task 2: Shielding with Kohaku (The Entry Point)
**Goal:** Convert public funds into private "Stealth Notes" using Kohaku.

### Steps
1.  **Shield Call:** Use the `kohaku.shield()` method (or equivalent) to deposit ERC-20 tokens.
2.  **Stealth Addressing:** script the generation of a destination stealth address.
    *   *Observation:* Notice how you don't send to a static comprehensive address, but a unique one-time derived address.
3.  **Verify Balance:** Check your private balance through the Kohaku interface.

### Nuances
- **Auto-Scanning:** How does Kohaku automatically detect incoming private notes without user intervention?

---

## Task 3: Private Transfers & Unshielding (The Privacy Loop)
**Goal:** Execute a private transfer to another Kohaku user and withdraw to public.

### Steps
1.  **Private Send:** Execute a `kohaku.transferPrivate()` transaction.
    *   Recipient should be another specific Kohaku-compatible address (or your own secondary wallet).
2.  **Unshield:** Withdraw funds back to a public Ethereum address using `kohaku.unshield()`.
3.  **Gas Relayer (Optional):** If supported, attempt a gas-less transaction where fees are paid from the shielded balance.

### Reflection Questions
- How does Kohaku handle the `snarkjs` proof generation in the background?
- Explain the difference between a "spending key" and a "viewing key" in the context of Kohaku's specific key management system.

---

## Task 4: Full Integration Script
**Goal:** Create a cohesive script `run_privacy_flow.js` that executes the lifecycle.

### Requirements
1.  **Modular Functions:**
    *   `initKohaku()`
    *   `shieldToPrivate(amount)`
    *   `sendPrivate(recipient)`
    *   `withdrawPublic(amount)`
2.  **Logging:** Log state changes (e.g., "Shielding complete. New Private Balance: X").
3.  **Error Handling:** Gracefully handle cases where proof generation fails or relays timeout.

---

## Final Deliverable Checklist
- [ ] Functional Node.js script performing the full Shield -> Private Transfer -> Unshield loop.
- [ ] `README.md` explaining how to run the script and any environment variables needed (`PRIVATE_KEY`, `RPC_URL`).
- [ ] Brief answers to the reflection questions.
