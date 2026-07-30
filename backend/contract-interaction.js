/**
 * Soroban Smart Contract Interaction Service
 * 
 * Full contract interaction layer demonstrating:
 * - new Contract() instantiation
 * - TransactionBuilder for constructing invocations
 * - prepareTransaction() for simulation + resource estimation
 * - sendTransaction() for submission to the Stellar Testnet
 * - simulateTransaction() for read-only queries
 * 
 * Covers all three deployed contracts:
 *   Token, Liquidity Pool, and Swap Router
 */

const {
  rpc,
  Contract,
  TransactionBuilder,
  Networks,
  Account,
  nativeToScVal,
  scValToNative,
  Address,
  Keypair,
} = require("@stellar/stellar-sdk");
const express = require("express");
const cors = require("cors");

// ─── Configuration ────────────────────────────────────────────
const RPC_URL = "https://soroban-testnet.stellar.org";
const NETWORK_PASSPHRASE = Networks.TESTNET;

const CONTRACT_IDS = {
  TOKEN: "CDBWJK7HIZGHGLH472ZEBK2Y4S5E2UVBUSTF6BRPZKEVCUI5OTKC7TZZ",
  LIQUIDITY_POOL: "CDT3YFP5U4E5UYACG24WZ4LKD3O3YUM73XPN2QJRPKSBIYQRQM7RSBJM",
  SWAP_ROUTER: "CAYPVNO3BGPBMTYRH2BZ4INKOMSUDK37FI4PX4VTETF5EZCSQIVOJTHF",
};

// Dummy source account for read-only simulation (no secret key needed)
const DUMMY_SOURCE = "GAAZI4TCR3TY5OJHCTJC2A4QSYRZPBW64EGLYJFMGWYVJ3M2B36JGG4A";

const rpcServer = new rpc.Server(RPC_URL);

// ─── Contract Instances ───────────────────────────────────────
const tokenContract = new Contract(CONTRACT_IDS.TOKEN);
const poolContract = new Contract(CONTRACT_IDS.LIQUIDITY_POOL);
const routerContract = new Contract(CONTRACT_IDS.SWAP_ROUTER);

// ─── Helper: Build & Simulate a Read-Only Transaction ─────────
async function simulateReadCall(contract, method, args = []) {
  const account = new Account(DUMMY_SOURCE, "0");

  const tx = new TransactionBuilder(account, {
    fee: "100",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  const simResult = await rpcServer.simulateTransaction(tx);

  if (rpc.Api.isSimulationSuccess(simResult) && simResult.result?.retval) {
    return scValToNative(simResult.result.retval);
  }

  throw new Error(`Simulation failed for ${method}: ${JSON.stringify(simResult)}`);
}

// ─── Helper: Build, Prepare & Send a Write Transaction ────────
async function executeWriteCall(contract, method, args, signerKeypair) {
  const sourceAccount = await rpcServer.getAccount(signerKeypair.publicKey());

  // Step 1: Build raw transaction with TransactionBuilder
  const tx = new TransactionBuilder(sourceAccount, {
    fee: "10000",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(60)
    .build();

  // Step 2: prepareTransaction - simulates and attaches resource footprint
  const preparedTx = await rpcServer.prepareTransaction(tx);

  // Step 3: Sign the prepared transaction
  preparedTx.sign(signerKeypair);

  // Step 4: sendTransaction to the Stellar network
  const sendResponse = await rpcServer.sendTransaction(preparedTx);

  if (sendResponse.status === "PENDING") {
    // Poll for confirmation
    let getResponse;
    let attempts = 0;
    do {
      await new Promise((r) => setTimeout(r, 2000));
      getResponse = await rpcServer.getTransaction(sendResponse.hash);
      attempts++;
    } while (getResponse.status === "NOT_FOUND" && attempts < 15);

    if (getResponse.status === "SUCCESS") {
      return {
        txHash: sendResponse.hash,
        result: getResponse.returnValue
          ? scValToNative(getResponse.returnValue)
          : null,
      };
    }
    throw new Error(`Transaction failed: ${getResponse.status}`);
  }

  throw new Error(`Send failed: ${sendResponse.status} - ${JSON.stringify(sendResponse.errorResult)}`);
}

// ═══════════════════════════════════════════════════════════════
//  SWAP ROUTER CONTRACT CALLS
// ═══════════════════════════════════════════════════════════════

/**
 * swap(user, amount_in, min_amount_out, is_a_to_b) → SwapResult
 * Executes a swap through the liquidity pool via the swap router.
 */
async function swap(userKeypair, amountIn, minAmountOut, isAToB) {
  const args = [
    new Address(userKeypair.publicKey()).toScVal(),
    nativeToScVal(BigInt(amountIn), { type: "i128" }),
    nativeToScVal(BigInt(minAmountOut), { type: "i128" }),
    nativeToScVal(isAToB, { type: "bool" }),
  ];
  return executeWriteCall(routerContract, "swap", args, userKeypair);
}

/**
 * quote(amount_in, is_a_to_b) → i128
 * Read-only: calculates expected swap output using pool reserves.
 */
async function getQuote(amountIn, isAToB) {
  const args = [
    nativeToScVal(BigInt(amountIn), { type: "i128" }),
    nativeToScVal(isAToB, { type: "bool" }),
  ];
  return simulateReadCall(routerContract, "quote", args);
}

/**
 * get_swap_count() → u32
 */
async function getSwapCount() {
  return simulateReadCall(routerContract, "get_swap_count");
}

/**
 * get_total_volume() → i128
 */
async function getTotalVolume() {
  return simulateReadCall(routerContract, "get_total_volume");
}

/**
 * get_fee() → u32
 * Returns the fee in basis points from the pool via the router.
 */
async function getRouterFee() {
  return simulateReadCall(routerContract, "get_fee");
}

// ═══════════════════════════════════════════════════════════════
//  LIQUIDITY POOL CONTRACT CALLS
// ═══════════════════════════════════════════════════════════════

/**
 * deposit(user, amount_a, amount_b) → i128 (new shares minted)
 */
async function deposit(userKeypair, amountA, amountB) {
  const args = [
    new Address(userKeypair.publicKey()).toScVal(),
    nativeToScVal(BigInt(amountA), { type: "i128" }),
    nativeToScVal(BigInt(amountB), { type: "i128" }),
  ];
  return executeWriteCall(poolContract, "deposit", args, userKeypair);
}

/**
 * withdraw(user, shares) → (i128, i128)
 */
async function withdraw(userKeypair, shares) {
  const args = [
    new Address(userKeypair.publicKey()).toScVal(),
    nativeToScVal(BigInt(shares), { type: "i128" }),
  ];
  return executeWriteCall(poolContract, "withdraw", args, userKeypair);
}

/**
 * get_reserves() → (i128, i128)
 */
async function getReserves() {
  return simulateReadCall(poolContract, "get_reserves");
}

/**
 * get_share_balance(user) → i128
 */
async function getShareBalance(userPublicKey) {
  const args = [new Address(userPublicKey).toScVal()];
  return simulateReadCall(poolContract, "get_share_balance", args);
}

/**
 * get_total_shares() → i128
 */
async function getTotalShares() {
  return simulateReadCall(poolContract, "get_total_shares");
}

/**
 * get_fee_bps() → u32
 */
async function getFeeBps() {
  return simulateReadCall(poolContract, "get_fee_bps");
}

/**
 * calculate_swap_amount(amount_in, reserve_in, reserve_out) → i128
 */
async function calculateSwapAmount(amountIn, reserveIn, reserveOut) {
  const args = [
    nativeToScVal(BigInt(amountIn), { type: "i128" }),
    nativeToScVal(BigInt(reserveIn), { type: "i128" }),
    nativeToScVal(BigInt(reserveOut), { type: "i128" }),
  ];
  return simulateReadCall(poolContract, "calculate_swap_amount", args);
}

// ═══════════════════════════════════════════════════════════════
//  TOKEN CONTRACT CALLS
// ═══════════════════════════════════════════════════════════════

/**
 * balance(addr) → i128
 */
async function getTokenBalance(userPublicKey) {
  const args = [new Address(userPublicKey).toScVal()];
  return simulateReadCall(tokenContract, "balance", args);
}

/**
 * transfer(from, to, amount)
 */
async function transferToken(fromKeypair, toPublicKey, amount) {
  const args = [
    new Address(fromKeypair.publicKey()).toScVal(),
    new Address(toPublicKey).toScVal(),
    nativeToScVal(BigInt(amount), { type: "i128" }),
  ];
  return executeWriteCall(tokenContract, "transfer", args, fromKeypair);
}

/**
 * total_supply() → i128
 */
async function getTokenTotalSupply() {
  return simulateReadCall(tokenContract, "total_supply");
}

/**
 * allowance(from, spender) → i128
 */
async function getTokenAllowance(fromPublicKey, spenderPublicKey) {
  const args = [
    new Address(fromPublicKey).toScVal(),
    new Address(spenderPublicKey).toScVal(),
  ];
  return simulateReadCall(tokenContract, "allowance", args);
}

// ═══════════════════════════════════════════════════════════════
//  EXPRESS HTTP API — Exposes contract state to the frontend
// ═══════════════════════════════════════════════════════════════

const app = express();
app.use(cors());
app.use(express.json());

const API_PORT = 8081;

// GET /api/reserves — Fetch live pool reserves from the contract
app.get("/api/reserves", async (req, res) => {
  try {
    const reserves = await getReserves();
    res.json({
      success: true,
      reserveA: reserves[0]?.toString() || "0",
      reserveB: reserves[1]?.toString() || "0",
    });
  } catch (err) {
    res.json({ success: false, error: err.message, reserveA: "0", reserveB: "0" });
  }
});

// GET /api/quote?amount=1000000&direction=a_to_b
app.get("/api/quote", async (req, res) => {
  try {
    const amount = req.query.amount || "10000000";
    const isAToB = req.query.direction !== "b_to_a";
    const result = await getQuote(amount, isAToB);
    res.json({ success: true, amountOut: result.toString() });
  } catch (err) {
    res.json({ success: false, error: err.message, amountOut: "0" });
  }
});

// GET /api/stats — Aggregate swap router statistics
app.get("/api/stats", async (req, res) => {
  try {
    const [swapCount, totalVolume, fee] = await Promise.all([
      getSwapCount().catch(() => 0),
      getTotalVolume().catch(() => 0),
      getRouterFee().catch(() => 30),
    ]);
    res.json({ success: true, swapCount, totalVolume: totalVolume.toString(), feeBps: fee });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});

// GET /api/pool — Pool info including shares and fee
app.get("/api/pool", async (req, res) => {
  try {
    const [reserves, totalShares, feeBps] = await Promise.all([
      getReserves().catch(() => [0, 0]),
      getTotalShares().catch(() => 0),
      getFeeBps().catch(() => 30),
    ]);
    res.json({
      success: true,
      reserveA: reserves[0]?.toString() || "0",
      reserveB: reserves[1]?.toString() || "0",
      totalShares: totalShares.toString(),
      feeBps,
    });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});

// GET /api/balance/:address — Token balance for a user
app.get("/api/balance/:address", async (req, res) => {
  try {
    const balance = await getTokenBalance(req.params.address);
    res.json({ success: true, balance: balance.toString() });
  } catch (err) {
    res.json({ success: false, error: err.message, balance: "0" });
  }
});

// GET /api/shares/:address — LP share balance for a user
app.get("/api/shares/:address", async (req, res) => {
  try {
    const shares = await getShareBalance(req.params.address);
    res.json({ success: true, shares: shares.toString() });
  } catch (err) {
    res.json({ success: false, error: err.message, shares: "0" });
  }
});

app.listen(API_PORT, () => {
  console.log(`🔗 Contract Interaction API running on http://localhost:${API_PORT}`);
  console.log(`   Endpoints: /api/reserves, /api/quote, /api/stats, /api/pool, /api/balance/:addr, /api/shares/:addr`);
  console.log(`   Contracts: Token=${CONTRACT_IDS.TOKEN.substring(0, 8)}...`);
  console.log(`              Pool=${CONTRACT_IDS.LIQUIDITY_POOL.substring(0, 8)}...`);
  console.log(`              Router=${CONTRACT_IDS.SWAP_ROUTER.substring(0, 8)}...`);
});

// Export for testing and other modules
module.exports = {
  swap,
  getQuote,
  getSwapCount,
  getTotalVolume,
  getRouterFee,
  deposit,
  withdraw,
  getReserves,
  getShareBalance,
  getTotalShares,
  getFeeBps,
  calculateSwapAmount,
  getTokenBalance,
  transferToken,
  getTokenTotalSupply,
  getTokenAllowance,
};
