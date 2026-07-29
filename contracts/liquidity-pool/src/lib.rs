#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, symbol_short, Address, Env};

#[contracttype]
pub enum DataKey {
    Admin,
    TokenA,
    TokenB,
    ReserveA,
    ReserveB,
    TotalShares,
    FeeBps,
    ShareBalance(Address),
    Initialized,
}

#[contract]
pub struct LiquidityPoolContract;

#[contractimpl]
impl LiquidityPoolContract {
    pub fn initialize(env: Env, admin: Address, token_a: Address, token_b: Address, fee_bps: u32) {
        if env.storage().persistent().has(&DataKey::Initialized) {
            panic!("already initialized");
        }
        admin.require_auth();
        if fee_bps > 10_000 { panic!("fee_bps must be <= 10000"); }

        env.storage().persistent().set(&DataKey::Admin, &admin);
        env.storage().persistent().set(&DataKey::TokenA, &token_a);
        env.storage().persistent().set(&DataKey::TokenB, &token_b);
        env.storage().persistent().set(&DataKey::ReserveA, &0_i128);
        env.storage().persistent().set(&DataKey::ReserveB, &0_i128);
        env.storage().persistent().set(&DataKey::TotalShares, &0_i128);
        env.storage().persistent().set(&DataKey::FeeBps, &fee_bps);
        env.storage().persistent().set(&DataKey::Initialized, &true);

        env.events().publish((symbol_short!("pool_init"),), (token_a, token_b, fee_bps));
    }

    /// Deposit tokens and receive LP shares.
    /// First deposit: shares = sqrt(amount_a * amount_b).
    /// Subsequent: proportional to existing reserves.
    pub fn deposit(env: Env, user: Address, amount_a: i128, amount_b: i128) -> i128 {
        user.require_auth();
        if amount_a <= 0 || amount_b <= 0 { panic!("amounts must be positive"); }

        let reserve_a: i128 = env.storage().persistent().get(&DataKey::ReserveA).unwrap_or(0);
        let reserve_b: i128 = env.storage().persistent().get(&DataKey::ReserveB).unwrap_or(0);
        let total_shares: i128 = env.storage().persistent().get(&DataKey::TotalShares).unwrap_or(0);

        let new_shares = if total_shares == 0 {
            let s = isqrt(amount_a * amount_b);
            if s == 0 { panic!("initial deposit too small"); }
            s
        } else {
            let sa = (amount_a * total_shares) / reserve_a;
            let sb = (amount_b * total_shares) / reserve_b;
            let s = if sa < sb { sa } else { sb };
            if s == 0 { panic!("deposit too small"); }
            s
        };

        env.storage().persistent().set(&DataKey::ReserveA, &(reserve_a + amount_a));
        env.storage().persistent().set(&DataKey::ReserveB, &(reserve_b + amount_b));

        let user_shares: i128 = env.storage().persistent().get(&DataKey::ShareBalance(user.clone())).unwrap_or(0);
        env.storage().persistent().set(&DataKey::ShareBalance(user.clone()), &(user_shares + new_shares));
        env.storage().persistent().set(&DataKey::TotalShares, &(total_shares + new_shares));

        env.events().publish((symbol_short!("liq_add"), user), (amount_a, amount_b, new_shares));
        new_shares
    }

    /// Withdraw tokens by burning LP shares.
    pub fn withdraw(env: Env, user: Address, shares: i128) -> (i128, i128) {
        user.require_auth();
        if shares <= 0 { panic!("shares must be positive"); }

        let user_shares: i128 = env.storage().persistent().get(&DataKey::ShareBalance(user.clone())).unwrap_or(0);
        if user_shares < shares { panic!("insufficient shares"); }

        let reserve_a: i128 = env.storage().persistent().get(&DataKey::ReserveA).unwrap();
        let reserve_b: i128 = env.storage().persistent().get(&DataKey::ReserveB).unwrap();
        let total_shares: i128 = env.storage().persistent().get(&DataKey::TotalShares).unwrap();

        let amount_a = (shares * reserve_a) / total_shares;
        let amount_b = (shares * reserve_b) / total_shares;

        env.storage().persistent().set(&DataKey::ReserveA, &(reserve_a - amount_a));
        env.storage().persistent().set(&DataKey::ReserveB, &(reserve_b - amount_b));
        env.storage().persistent().set(&DataKey::ShareBalance(user.clone()), &(user_shares - shares));
        env.storage().persistent().set(&DataKey::TotalShares, &(total_shares - shares));

        env.events().publish((symbol_short!("liq_rem"), user), (amount_a, amount_b, shares));
        (amount_a, amount_b)
    }

    pub fn get_reserves(env: Env) -> (i128, i128) {
        let a: i128 = env.storage().persistent().get(&DataKey::ReserveA).unwrap_or(0);
        let b: i128 = env.storage().persistent().get(&DataKey::ReserveB).unwrap_or(0);
        (a, b)
    }

    /// Constant-product AMM swap calculation with fee.
    pub fn calculate_swap_amount(env: Env, amount_in: i128, reserve_in: i128, reserve_out: i128) -> i128 {
        if amount_in <= 0 || reserve_in <= 0 || reserve_out <= 0 { panic!("invalid amounts"); }
        let fee_bps: u32 = env.storage().persistent().get(&DataKey::FeeBps).unwrap_or(30);
        let after_fee = (amount_in * (10_000 - fee_bps as i128)) / 10_000;
        (after_fee * reserve_out) / (reserve_in + after_fee)
    }

    pub fn get_share_balance(env: Env, user: Address) -> i128 {
        env.storage().persistent().get(&DataKey::ShareBalance(user)).unwrap_or(0)
    }

    pub fn get_total_shares(env: Env) -> i128 {
        env.storage().persistent().get(&DataKey::TotalShares).unwrap_or(0)
    }

    pub fn get_fee_bps(env: Env) -> u32 {
        env.storage().persistent().get(&DataKey::FeeBps).unwrap_or(30)
    }

    pub fn get_tokens(env: Env) -> (Address, Address) {
        let a: Address = env.storage().persistent().get(&DataKey::TokenA).unwrap();
        let b: Address = env.storage().persistent().get(&DataKey::TokenB).unwrap();
        (a, b)
    }

    /// Update reserves (called by swap-router after a swap). Admin only.
    pub fn update_reserves(env: Env, new_reserve_a: i128, new_reserve_b: i128) {
        let admin: Address = env.storage().persistent().get(&DataKey::Admin).unwrap();
        admin.require_auth();
        env.storage().persistent().set(&DataKey::ReserveA, &new_reserve_a);
        env.storage().persistent().set(&DataKey::ReserveB, &new_reserve_b);
    }
}

fn isqrt(n: i128) -> i128 {
    if n <= 0 { return 0; }
    let mut x = n;
    let mut y = (x + 1) / 2;
    while y < x { x = y; y = (x + n / x) / 2; }
    x
}

mod test;
