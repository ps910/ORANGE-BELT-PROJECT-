/**
 * Soroban Smart Contract Service — Frontend Contract Function Matching
 *
 * This module maps EVERY public function defined in the three deployed Soroban
 * smart contracts (Token, Liquidity Pool, Swap Router) to callable TypeScript
 * functions using @stellar/stellar-sdk.
 *
 * Contract Function Cross-Reference:
 *
 * SWAP ROUTER (CAYPVNO3...):
 *   swap(user, amount_in, min_amount_out, is_a_to_b) → SwapResult
 *   quote(amount_in, is_a_to_b) → i128
 *   get_swap_count() → u32
 *   get_total_volume() → i128
 *   get_fee() → u32
 *
 * LIQUIDITY POOL (CDT3YFP5...):
 *   deposit(user, amount_a, amount_b) → i128
 *   withdraw(user, shares) → (i128, i128)
 *   get_reserves() → (i128, i128)
 *   get_share_balance(user) → i128
 *   get_total_shares() → i128
 *   get_fee_bps() → u32
 *   calculate_swap_amount(amount_in, reserve_in, reserve_out) → i128
 *
 * TOKEN (CDBWJK7H...):
 *   balance(addr) → i128
 *   transfer(from, to, amount)
 *   mint(to, amount)
 *   burn(from, amount)
 *   approve(from, spender, amount)
 *   allowance(from, spender) → i128
 *   total_supply() → i128
 *   name() → String
 *   symbol() → String
 *   decimals() → u32
 */

import {
  rpc,
  Contract,
  TransactionBuilder,
  Account,
  nativeToScVal,
  scValToNative,
  Address,
} from "@stellar/stellar-sdk";
import { NETWORKS, CONTRACT_ADDRESSES } from "../config/contracts";

// ─── RPC Configuration ────────────────────────────────────────
const rpcServer = new rpc.Server(NETWORKS.TESTNET.rpcUrl);
const NETWORK_PASSPHRASE = NETWORKS.TESTNET.networkPassphrase;

// Dummy source account for read-only simulations
const DUMMY_SOURCE =
  "GAAZI4TCR3TY5OJHCTJC2A4QSYRZPBW64EGLYJFMGWYVJ3M2B36JGG4A";

// ─── Contract Instances ───────────────────────────────────────
const tokenContract = new Contract(CONTRACT_ADDRESSES.TOKEN);
const poolContract = new Contract(CONTRACT_ADDRESSES.LIQUIDITY_POOL);
const routerContract = new Contract(CONTRACT_ADDRESSES.SWAP_ROUTER);

// ═══════════════════════════════════════════════════════════════
//  HELPER: Read-Only Simulation
// ═══════════════════════════════════════════════════════════════

/**
 * Build a transaction, simulate it against the Soroban RPC, and return
 * the decoded result. Used for all read-only contract queries.
 */
async function simulateReadCall<T>(
  contract: Contract,
  method: string,
  args: any[] = []
): Promise<T> {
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
    return scValToNative(simResult.result.retval) as T;
  }

  throw new Error(`Simulation failed for ${method}`);
}

/**
 * Build, prepare, and sign a write transaction using the user's wallet.
 * Returns the XDR string for wallet signing.
 */
function buildWriteTransaction(
  contract: Contract,
  method: string,
  args: any[],
  sourcePublicKey: string
): string {
  const account = new Account(sourcePublicKey, "0");

  const tx = new TransactionBuilder(account, {
    fee: "10000",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(60)
    .build();

  return tx.toXDR();
}

// ═══════════════════════════════════════════════════════════════
//  SWAP ROUTER CONTRACT — Matches swap-router/src/lib.rs
// ═══════════════════════════════════════════════════════════════

/**
 * swap(user, amount_in, min_amount_out, is_a_to_b) → SwapResult
 *
 * Executes a token swap through the liquidity pool via the swap router.
 * Matches: SwapRouterContract::swap() in swap-router/src/lib.rs:63
 */
export async function executeSwap(
  userPublicKey: string,
  amountIn: bigint,
  minAmountOut: bigint,
  isAToB: boolean
): Promise<string> {
  const args = [
    new Address(userPublicKey).toScVal(),
    nativeToScVal(amountIn, { type: "i128" }),
    nativeToScVal(minAmountOut, { type: "i128" }),
    nativeToScVal(isAToB, { type: "bool" }),
  ];

  return buildWriteTransaction(
    routerContract,
    "swap",
    args,
    userPublicKey
  );
}

/**
 * quote(amount_in, is_a_to_b) → i128
 *
 * Read-only: Calculates expected swap output using pool reserves.
 * Matches: SwapRouterContract::quote() in swap-router/src/lib.rs:140
 */
export async function getQuote(
  amountIn: bigint,
  isAToB: boolean
): Promise<bigint> {
  const args = [
    nativeToScVal(amountIn, { type: "i128" }),
    nativeToScVal(isAToB, { type: "bool" }),
  ];
  return simulateReadCall<bigint>(routerContract, "quote", args);
}

/**
 * get_swap_count() → u32
 *
 * Matches: SwapRouterContract::get_swap_count() in swap-router/src/lib.rs:149
 */
export async function getSwapCount(): Promise<number> {
  return simulateReadCall<number>(routerContract, "get_swap_count");
}

/**
 * get_total_volume() → i128
 *
 * Matches: SwapRouterContract::get_total_volume() in swap-router/src/lib.rs:153
 */
export async function getTotalVolume(): Promise<bigint> {
  return simulateReadCall<bigint>(routerContract, "get_total_volume");
}

/**
 * get_fee() → u32
 *
 * Returns the fee in basis points from the pool via the router.
 * Matches: SwapRouterContract::get_fee() in swap-router/src/lib.rs:157
 */
export async function getRouterFee(): Promise<number> {
  return simulateReadCall<number>(routerContract, "get_fee");
}

// ═══════════════════════════════════════════════════════════════
//  LIQUIDITY POOL CONTRACT — Matches liquidity-pool/src/lib.rs
// ═══════════════════════════════════════════════════════════════

/**
 * deposit(user, amount_a, amount_b) → i128
 *
 * Deposit tokens into the liquidity pool and receive LP shares.
 * Matches: LiquidityPoolContract::deposit() in liquidity-pool/src/lib.rs:44
 */
export async function deposit(
  userPublicKey: string,
  amountA: bigint,
  amountB: bigint
): Promise<string> {
  const args = [
    new Address(userPublicKey).toScVal(),
    nativeToScVal(amountA, { type: "i128" }),
    nativeToScVal(amountB, { type: "i128" }),
  ];

  return buildWriteTransaction(
    poolContract,
    "deposit",
    args,
    userPublicKey
  );
}

/**
 * withdraw(user, shares) → (i128, i128)
 *
 * Withdraw tokens by burning LP shares.
 * Matches: LiquidityPoolContract::withdraw() in liquidity-pool/src/lib.rs:76
 */
export async function withdraw(
  userPublicKey: string,
  shares: bigint
): Promise<string> {
  const args = [
    new Address(userPublicKey).toScVal(),
    nativeToScVal(shares, { type: "i128" }),
  ];

  return buildWriteTransaction(
    poolContract,
    "withdraw",
    args,
    userPublicKey
  );
}

/**
 * get_reserves() → (i128, i128)
 *
 * Read-only: Fetch current pool reserves (reserveA, reserveB).
 * Matches: LiquidityPoolContract::get_reserves() in liquidity-pool/src/lib.rs:99
 */
export async function getReserves(): Promise<{
  reserveA: bigint;
  reserveB: bigint;
}> {
  const result = await simulateReadCall<[bigint, bigint]>(
    poolContract,
    "get_reserves"
  );
  return {
    reserveA: result[0],
    reserveB: result[1],
  };
}

/**
 * get_share_balance(user) → i128
 *
 * Read-only: Get a user's LP share balance.
 * Matches: LiquidityPoolContract::get_share_balance() in liquidity-pool/src/lib.rs:113
 */
export async function getShareBalance(
  userPublicKey: string
): Promise<bigint> {
  const args = [new Address(userPublicKey).toScVal()];
  return simulateReadCall<bigint>(poolContract, "get_share_balance", args);
}

/**
 * get_total_shares() → i128
 *
 * Matches: LiquidityPoolContract::get_total_shares() in liquidity-pool/src/lib.rs:117
 */
export async function getTotalShares(): Promise<bigint> {
  return simulateReadCall<bigint>(poolContract, "get_total_shares");
}

/**
 * get_fee_bps() → u32
 *
 * Matches: LiquidityPoolContract::get_fee_bps() in liquidity-pool/src/lib.rs:121
 */
export async function getFeeBps(): Promise<number> {
  return simulateReadCall<number>(poolContract, "get_fee_bps");
}

/**
 * calculate_swap_amount(amount_in, reserve_in, reserve_out) → i128
 *
 * Constant-product AMM swap calculation with fee deduction.
 * Matches: LiquidityPoolContract::calculate_swap_amount() in liquidity-pool/src/lib.rs:106
 */
export async function calculateSwapAmount(
  amountIn: bigint,
  reserveIn: bigint,
  reserveOut: bigint
): Promise<bigint> {
  const args = [
    nativeToScVal(amountIn, { type: "i128" }),
    nativeToScVal(reserveIn, { type: "i128" }),
    nativeToScVal(reserveOut, { type: "i128" }),
  ];
  return simulateReadCall<bigint>(
    poolContract,
    "calculate_swap_amount",
    args
  );
}

// ═══════════════════════════════════════════════════════════════
//  TOKEN CONTRACT — Matches token/src/lib.rs
// ═══════════════════════════════════════════════════════════════

/**
 * balance(addr) → i128
 *
 * Read-only: Get token balance for an address.
 * Matches: TokenContract::balance() in token/src/lib.rs:73
 */
export async function getTokenBalance(
  userPublicKey: string
): Promise<bigint> {
  const args = [new Address(userPublicKey).toScVal()];
  return simulateReadCall<bigint>(tokenContract, "balance", args);
}

/**
 * transfer(from, to, amount)
 *
 * Transfer tokens between addresses.
 * Matches: TokenContract::transfer() in token/src/lib.rs:60
 */
export async function transfer(
  fromPublicKey: string,
  toPublicKey: string,
  amount: bigint
): Promise<string> {
  const args = [
    new Address(fromPublicKey).toScVal(),
    new Address(toPublicKey).toScVal(),
    nativeToScVal(amount, { type: "i128" }),
  ];

  return buildWriteTransaction(
    tokenContract,
    "transfer",
    args,
    fromPublicKey
  );
}

/**
 * mint(to, amount)
 *
 * Mint new tokens (admin only).
 * Matches: TokenContract::mint() in token/src/lib.rs:34
 */
export async function mint(
  adminPublicKey: string,
  toPublicKey: string,
  amount: bigint
): Promise<string> {
  const args = [
    new Address(toPublicKey).toScVal(),
    nativeToScVal(amount, { type: "i128" }),
  ];

  return buildWriteTransaction(
    tokenContract,
    "mint",
    args,
    adminPublicKey
  );
}

/**
 * burn(from, amount)
 *
 * Burn tokens from an address.
 * Matches: TokenContract::burn() in token/src/lib.rs:47
 */
export async function burn(
  fromPublicKey: string,
  amount: bigint
): Promise<string> {
  const args = [
    new Address(fromPublicKey).toScVal(),
    nativeToScVal(amount, { type: "i128" }),
  ];

  return buildWriteTransaction(
    tokenContract,
    "burn",
    args,
    fromPublicKey
  );
}

/**
 * approve(from, spender, amount)
 *
 * Approve a spender to spend tokens on behalf of the owner.
 * Matches: TokenContract::approve() in token/src/lib.rs:97
 */
export async function approve(
  fromPublicKey: string,
  spenderPublicKey: string,
  amount: bigint
): Promise<string> {
  const args = [
    new Address(fromPublicKey).toScVal(),
    new Address(spenderPublicKey).toScVal(),
    nativeToScVal(amount, { type: "i128" }),
  ];

  return buildWriteTransaction(
    tokenContract,
    "approve",
    args,
    fromPublicKey
  );
}

/**
 * allowance(from, spender) → i128
 *
 * Read-only: Get the allowance for a spender.
 * Matches: TokenContract::allowance() in token/src/lib.rs:93
 */
export async function getAllowance(
  fromPublicKey: string,
  spenderPublicKey: string
): Promise<bigint> {
  const args = [
    new Address(fromPublicKey).toScVal(),
    new Address(spenderPublicKey).toScVal(),
  ];
  return simulateReadCall<bigint>(tokenContract, "allowance", args);
}

/**
 * total_supply() → i128
 *
 * Matches: TokenContract::total_supply() in token/src/lib.rs:77
 */
export async function getTotalSupply(): Promise<bigint> {
  return simulateReadCall<bigint>(tokenContract, "total_supply");
}

/**
 * name() → String
 *
 * Matches: TokenContract::name() in token/src/lib.rs:81
 */
export async function getTokenName(): Promise<string> {
  return simulateReadCall<string>(tokenContract, "name");
}

/**
 * symbol() → String
 *
 * Matches: TokenContract::symbol() in token/src/lib.rs:85
 */
export async function getTokenSymbol(): Promise<string> {
  return simulateReadCall<string>(tokenContract, "symbol");
}

/**
 * decimals() → u32
 *
 * Matches: TokenContract::decimals() in token/src/lib.rs:89
 */
export async function getTokenDecimals(): Promise<number> {
  return simulateReadCall<number>(tokenContract, "decimals");
}

// ═══════════════════════════════════════════════════════════════
//  CONVENIENCE EXPORTS — Contract instances for advanced use
// ═══════════════════════════════════════════════════════════════

export const contracts = {
  token: tokenContract,
  pool: poolContract,
  router: routerContract,
} as const;

export const contractIds = CONTRACT_ADDRESSES;
