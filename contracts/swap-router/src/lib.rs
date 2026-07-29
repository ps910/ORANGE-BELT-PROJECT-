#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, symbol_short, Address, Env};

// ── Cross-contract client stubs ──
// Generated from the compiled WASM files of sibling contracts.
// This avoids linking their code into swap-router's WASM (no duplicate symbols).
mod token_client {
    soroban_sdk::contractimport!(
        file = "../../target/wasm32v1-none/release/token.wasm"
    );
}

mod pool_client {
    soroban_sdk::contractimport!(
        file = "../../target/wasm32v1-none/release/liquidity_pool.wasm"
    );
}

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

    /// Execute a swap through the liquidity pool (inter-contract communication).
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

        // INTER-CONTRACT CALL 1: Get reserves from pool
        let pool = pool_client::Client::new(&env, &pool_addr);
        let (reserve_a, reserve_b) = pool.get_reserves();

        let (reserve_in, reserve_out) = if is_a_to_b {
            (reserve_a, reserve_b)
        } else {
            (reserve_b, reserve_a)
        };

        if reserve_in == 0 || reserve_out == 0 { panic!("pool has no liquidity"); }

        // INTER-CONTRACT CALL 2: Calculate swap output
        let amount_out = pool.calculate_swap_amount(&amount_in, &reserve_in, &reserve_out);

        // Slippage protection
        if amount_out < min_amount_out {
            env.events().publish(
                (symbol_short!("swap_err"),),
                (user.clone(), amount_in, amount_out, min_amount_out),
            );
            panic!("slippage: output below minimum");
        }

        // INTER-CONTRACT CALL 3 & 4: Transfer tokens
        let (token_in_addr, token_out_addr) = if is_a_to_b {
            (token_a_addr, token_b_addr)
        } else {
            (token_b_addr, token_a_addr)
        };

        let token_in = token_client::Client::new(&env, &token_in_addr);
        let token_out = token_client::Client::new(&env, &token_out_addr);
        token_in.transfer(&user, &pool_addr, &amount_in);
        token_out.transfer(&pool_addr, &user, &amount_out);

        // INTER-CONTRACT CALL 5: Update pool reserves
        let (new_ra, new_rb) = if is_a_to_b {
            (reserve_a + amount_in, reserve_b - amount_out)
        } else {
            (reserve_a - amount_out, reserve_b + amount_in)
        };
        pool.update_reserves(&new_ra, &new_rb);

        // Update router stats
        let fee_bps = pool.get_fee_bps();
        let fee_amount = (amount_in * fee_bps as i128) / 10_000;
        let count: u32 = env.storage().persistent().get(&DataKey::SwapCount).unwrap_or(0);
        let vol: i128 = env.storage().persistent().get(&DataKey::TotalVolume).unwrap_or(0);
        let new_count = count + 1;
        env.storage().persistent().set(&DataKey::SwapCount, &new_count);
        env.storage().persistent().set(&DataKey::TotalVolume, &(vol + amount_in));

        let result = SwapResult { amount_in, amount_out, fee_amount, swap_number: new_count };

        env.events().publish(
            (symbol_short!("swap_ok"), user),
            (amount_in, amount_out, fee_amount, new_count),
        );

        result
    }

    pub fn quote(env: Env, amount_in: i128, is_a_to_b: bool) -> i128 {
        let pool_addr: Address = env.storage().persistent().get(&DataKey::PoolContract).unwrap();
        let pool = pool_client::Client::new(&env, &pool_addr);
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
        let pool = pool_client::Client::new(&env, &pool_addr);
        pool.get_fee_bps()
    }
}

// Tests use the crate-level imports (token, liquidity-pool) for test registration
// while the WASM build uses contractimport! from compiled WASMs above.
#[cfg(test)]
mod test;
