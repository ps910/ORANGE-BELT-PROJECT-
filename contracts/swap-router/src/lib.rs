#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, symbol_short, Address, Env};

// ── Cross-contract client imports ──
// These use the contract structs from sibling crates to generate
// type-safe client stubs for inter-contract calls.
use token::TokenContractClient;
use liquidity_pool::LiquidityPoolContractClient;

#[contracttype]
pub enum DataKey {
    Admin,
    TokenContractA,
    TokenContractB,
    PoolContract,
    SwapCount,
    TotalVolume,
}

#[contracttype]
#[derive(Clone, Debug)]
pub struct SwapResult {
    pub amount_in: i128,
    pub amount_out: i128,
    pub fee_amount: i128,
    pub swap_number: u32,
}

#[contract]
pub struct SwapRouterContract;

#[contractimpl]
impl SwapRouterContract {
    /// Initialize the router with references to token contracts and the pool.
    pub fn initialize(
        env: Env,
        admin: Address,
        token_a: Address,
        token_b: Address,
        pool_contract: Address,
    ) {
        if env.storage().persistent().has(&DataKey::Admin) {
            panic!("already initialized");
        }
        admin.require_auth();
        env.storage().persistent().set(&DataKey::Admin, &admin);
        env.storage().persistent().set(&DataKey::TokenContractA, &token_a);
        env.storage().persistent().set(&DataKey::TokenContractB, &token_b);
        env.storage().persistent().set(&DataKey::PoolContract, &pool_contract);
        env.storage().persistent().set(&DataKey::SwapCount, &0_u32);
        env.storage().persistent().set(&DataKey::TotalVolume, &0_i128);
    }

    /// Execute a swap through the liquidity pool.
    ///
    /// **Inter-contract communication flow:**
    /// 1. Calls `pool.get_reserves()` to read current reserves
    /// 2. Calls `pool.calculate_swap_amount()` for price quote
    /// 3. Enforces slippage protection
    /// 4. Calls `token_in.transfer(user → pool)` to send input tokens
    /// 5. Calls `token_out.transfer(pool → user)` to receive output tokens
    /// 6. Calls `pool.update_reserves()` to update AMM state
    /// 7. Emits `swap_ok` event
    pub fn swap(
        env: Env,
        user: Address,
        amount_in: i128,
        min_amount_out: i128,
        is_a_to_b: bool,
    ) -> SwapResult {
        user.require_auth();
        if amount_in <= 0 { panic!("amount must be positive"); }

        let pool_addr: Address = env.storage().persistent().get(&DataKey::PoolContract).unwrap();
        let token_a_addr: Address = env.storage().persistent().get(&DataKey::TokenContractA).unwrap();
        let token_b_addr: Address = env.storage().persistent().get(&DataKey::TokenContractB).unwrap();

        // ── INTER-CONTRACT CALL 1: Get reserves from pool ──
        let pool = LiquidityPoolContractClient::new(&env, &pool_addr);
        let (reserve_a, reserve_b) = pool.get_reserves();

        let (reserve_in, reserve_out) = if is_a_to_b {
            (reserve_a, reserve_b)
        } else {
            (reserve_b, reserve_a)
        };

        if reserve_in == 0 || reserve_out == 0 {
            panic!("pool has no liquidity");
        }

        // ── INTER-CONTRACT CALL 2: Calculate swap output ──
        let amount_out = pool.calculate_swap_amount(&amount_in, &reserve_in, &reserve_out);

        // ── Step 3: Slippage protection ──
        if amount_out < min_amount_out {
            env.events().publish(
                (symbol_short!("swap_err"),),
                (user.clone(), amount_in, amount_out, min_amount_out),
            );
            panic!("slippage: output below minimum");
        }

        // ── INTER-CONTRACT CALL 3 & 4: Transfer tokens ──
        let (token_in_addr, token_out_addr) = if is_a_to_b {
            (token_a_addr, token_b_addr)
        } else {
            (token_b_addr, token_a_addr)
        };

        let token_in = TokenContractClient::new(&env, &token_in_addr);
        let token_out = TokenContractClient::new(&env, &token_out_addr);

        // Transfer input tokens: user → pool
        token_in.transfer(&user, &pool_addr, &amount_in);
        // Transfer output tokens: pool → user
        token_out.transfer(&pool_addr, &user, &amount_out);

        // ── INTER-CONTRACT CALL 5: Update pool reserves ──
        let (new_ra, new_rb) = if is_a_to_b {
            (reserve_a + amount_in, reserve_b - amount_out)
        } else {
            (reserve_a - amount_out, reserve_b + amount_in)
        };
        pool.update_reserves(&new_ra, &new_rb);

        // ── Update router stats ──
        let fee_bps = pool.get_fee_bps();
        let fee_amount = (amount_in * fee_bps as i128) / 10_000;
        let count: u32 = env.storage().persistent().get(&DataKey::SwapCount).unwrap_or(0);
        let vol: i128 = env.storage().persistent().get(&DataKey::TotalVolume).unwrap_or(0);
        let new_count = count + 1;
        env.storage().persistent().set(&DataKey::SwapCount, &new_count);
        env.storage().persistent().set(&DataKey::TotalVolume, &(vol + amount_in));

        let result = SwapResult {
            amount_in,
            amount_out,
            fee_amount,
            swap_number: new_count,
        };

        // ── Emit SwapCompleted event ──
        env.events().publish(
            (symbol_short!("swap_ok"), user),
            (amount_in, amount_out, fee_amount, new_count),
        );

        result
    }

    /// Get a quote without executing (read-only inter-contract call).
    pub fn quote(env: Env, amount_in: i128, is_a_to_b: bool) -> i128 {
        let pool_addr: Address = env.storage().persistent().get(&DataKey::PoolContract).unwrap();
        let pool = LiquidityPoolContractClient::new(&env, &pool_addr);
        let (ra, rb) = pool.get_reserves();
        let (ri, ro) = if is_a_to_b { (ra, rb) } else { (rb, ra) };
        if ri == 0 || ro == 0 { return 0; }
        pool.calculate_swap_amount(&amount_in, &ri, &ro)
    }

    pub fn get_swap_count(env: Env) -> u32 {
        env.storage().persistent().get(&DataKey::SwapCount).unwrap_or(0)
    }

    pub fn get_total_volume(env: Env) -> i128 {
        env.storage().persistent().get(&DataKey::TotalVolume).unwrap_or(0)
    }

    pub fn get_fee(env: Env) -> u32 {
        let pool_addr: Address = env.storage().persistent().get(&DataKey::PoolContract).unwrap();
        let pool = LiquidityPoolContractClient::new(&env, &pool_addr);
        pool.get_fee_bps()
    }
}

mod test;
