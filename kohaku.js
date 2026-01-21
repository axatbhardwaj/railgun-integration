import {
  createRailgunAccount,
  createRailgunIndexer,
  RAILGUN_CONFIG_BY_CHAIN_ID,
} from "@kohaku-eth/railgun";
import { createFileStorageLayer } from "@kohaku-eth/railgun/storage/layers/file";
import { ethers } from "ethers";
import dotenv from "dotenv";

dotenv.config();

// Persistent storage for merkle trees and account notebooks
const indexerStorage = createFileStorageLayer('./railgun-cache.json');
const accountStorage = createFileStorageLayer('./account-cache.json');

/**
 * Helper to initialize Railgun account and indexer
 */
async function getRailgunContext(mnemonic, provider, chainId = 11155111) {
  const network = RAILGUN_CONFIG_BY_CHAIN_ID[chainId.toString()];
  if (!network) throw new Error(`Unsupported chain ID: ${chainId}`);

  const indexer = await createRailgunIndexer({
    network,
    // Use a recent block to speed up sync for testing (Sepolia block 10088139 was the shield tx)
    startBlock: 10088100, 
    provider,
    storage: indexerStorage,
  });

  const account = await createRailgunAccount({
    credential: {
      type: "mnemonic",
      mnemonic,
      accountIndex: 0,
    },
    indexer,
    storage: accountStorage,
  });

  return { account, indexer, network };
}

export async function shield(amountEth, wallet) {
  console.log("--- STARTING SHIELD ---");
  const { account } = await getRailgunContext(process.env.MNEMONIC, wallet.provider);
  const railgunAddress = await account.getRailgunAddress();
  console.log("Target Railgun Address:", railgunAddress);

  const amount = ethers.parseEther(amountEth);
  const shieldTx = await account.shieldNative(amount);

  const tx = await wallet.sendTransaction({
    to: shieldTx.to,
    data: shieldTx.data,
    value: shieldTx.value,
    gasLimit: 3000000,
  });
  console.log("Shield Tx Hash:", tx.hash);
  await tx.wait();
  console.log("Shield Confirmed!");
}

export async function checkBalance(provider) {
  console.log("--- CHECKING BALANCE ---");
  const { account, indexer } = await getRailgunContext(process.env.MNEMONIC, provider);

  if (indexer.sync) {
    console.log("Syncing... (this may take time)");
    await indexer.sync();
  }

  const balance = await account.getBalance();
  console.log("Private Balance (ETH):", ethers.formatEther(balance));
  return balance;
}

export async function transfer(toRailgunAddress, amountEth, provider) {
  console.log("--- PRIVATE TRANSFER 0zk -> 0zk ---");
  const { account, indexer } = await getRailgunContext(process.env.MNEMONIC, provider);
  
  // Need to sync to find spendable notes
  if (indexer.sync) {
    console.log("Syncing before transfer...");
    await indexer.sync();
  }

  const amount = ethers.parseEther(amountEth);
  // Transfer ETH (native token is represented by ZeroAddress in some contexts, but internal transfer logic usually expects WETH address or specific token handling. 
  // Looking at transfer.ts: makeCreateTransfer calls getTransactNotes(token, ...)
  // If we pass ZeroAddress, getERC20TokenData might handle it. 
  // However, transfer logic usually works with wrapped tokens for uniformity or native if supported.
  // Let's assume passed token address. For native transfers, Railgun often uses WETH address internally if it's shielding, but for pure 0zk transfer it's just a note.
  // The 'transfer' function in transfer.ts takes (token: Address, ...)
  // In `checkBalance` we used `account.getBalance()` which defaulted to WETH/Zero handling.
  // Let's use ZeroAddress for now, if it fails we try WETH.
  
  // Actually, checking transfer.ts:
  // "transferring", value, " of ", token
  // It uses getTransactNotes.
  
  const txData = await account.transfer(
      ethers.ZeroAddress, // Token (Native/WETH)
      amount,
      toRailgunAddress
  );

  console.log("Submitting Transfer Transaction...");
  // Use a random wallet provider or the one passed to sign the public wrapper tx (the 0zk proof is inside data)
  const wallet = new ethers.Wallet.fromPhrase(process.env.MNEMONIC, provider);
  const tx = await wallet.sendTransaction({
    to: txData.to,
    data: txData.data,
    value: txData.value ?? 0n,
    gasLimit: 6000000, // ZK proofs are gas heavy
  });
  console.log("Transfer Tx Hash:", tx.hash);
  await tx.wait();
  console.log("Transfer Confirmed!");
}

export async function unshield(amountEth, toPublicAddress, provider) {
    console.log("--- UNSHIELDING 0zk -> 0x ---");
    const { account, indexer } = await getRailgunContext(process.env.MNEMONIC, provider);

    if (indexer.sync) {
        console.log("Syncing before unshield...");
        await indexer.sync();
    }

    const amount = ethers.parseEther(amountEth);
    
    // Use unshieldNative for ETH
    const txData = await account.unshieldNative(
        amount,
        toPublicAddress
    );

    console.log("Submitting Unshield Transaction...");
    const wallet = new ethers.Wallet.fromPhrase(process.env.MNEMONIC, provider);
    const tx = await wallet.sendTransaction({
        to: txData.to,
        data: txData.data,
        value: txData.value ?? 0n,
        gasLimit: 6000000,
    });
    console.log("Unshield Tx Hash:", tx.hash);
    await tx.wait();
    console.log("Unshield Confirmed!");
}

// CLI Usage
if (require.main === module) {
  const run = async () => {
    const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
    
    const command = process.argv[2]; 
    // Usage: 
    // bun kohaku.js balance
    // bun kohaku.js shield 0.01
    // bun kohaku.js unshield 0.01 0xPublicAddr
    // bun kohaku.js transfer 0.01 0zkAddr
    
    try {
      if (command === "balance") {
        await checkBalance(provider);
      } else if (command === "shield") {
        const amount = process.argv[3];
        const wallet = ethers.Wallet.fromPhrase(process.env.MNEMONIC, provider);
        await shield(amount, wallet);
      } else if (command === "unshield") {
        const amount = process.argv[3];
        const to = process.argv[4];
        await unshield(amount, to, provider);
      } else if (command === "transfer") {
        const amount = process.argv[3];
        const to = process.argv[4];
        await transfer(to, amount, provider);
      } else {
        console.log("Usage: bun kohaku.js [balance|shield|unshield|transfer] [args...]");
      }
    } catch (e) {
      console.error(e);
    }
  };
  
  run();
}