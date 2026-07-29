#![cfg(test)]
use crate::{SwapRouterContract, SwapRouterContractClient};
use liquidity_pool::{LiquidityPoolContract, LiquidityPoolContractClient};
use soroban_sdk::{testutils::Address as _, Address, Env, String};
use token::{TokenContract, TokenContractClient};

/// Full integration setup: deploys token_a, token_b, pool, and router.
/// Seeds the pool with initial liquidity.
fn setup_full<'a>(
    env: &'a Env,
) -> (
    SwapRouterContractClient<'a>,
    TokenContractClient<'a>,
    TokenContractClient<'a>,
    LiquidityPoolContractClient<'a>,
    Address,
    Address,
    Address,
) {
    let admin = Address::generate(env);
    let user = Address::generate(env);

    // Deploy token A
    let token_a_id = env.register(TokenContract, ());
    let token_a = TokenContractClient::new(env, &token_a_id);
    token_a.initialize(
        &admin,
        &String::from_str(env, "Token A"),
        &String::from_str(env, "TKA"),
        &7,
    );

    // Deploy token B
    let token_b_id = env.register(TokenContract, ());
    let token_b = TokenContractClient::new(env, &token_b_id);
    token_b.initialize(
        &admin,
        &String::from_str(env, "Token B"),
        &String::from_str(env, "TKB"),
        &7,
    );

    // Deploy liquidity pool
    let pool_id = env.register(LiquidityPoolContract, ());
    let pool = LiquidityPoolContractClient::new(env, &pool_id);
    pool.initialize(&admin, &token_a_id, &token_b_id, &30);

    // Deploy swap router
    let router_id = env.register(SwapRouterContract, ());
    let router = SwapRouterContractClient::new(env, &router_id);
    router.initialize(&admin, &token_a_id, &token_b_id, &pool_id);

    // Seed pool with liquidity
    pool.deposit(&admin, &1_000_000, &4_000_000);

    // Mint tokens to user for swapping
    token_a.mint(&user, &100_000);
    // Pool needs token balances for transfers
    token_b.mint(&pool_id, &4_000_000);
    token_a.mint(&pool_id, &1_000_000);

    (router, token_a, token_b, pool, admin, user, pool_id)
}

#[test]
fn test_full_swap_a_to_b() {
    let env = Env::default();
    env.mock_all_auths_allowing_non_root_auth();
    let (router, token_a, token_b, _pool, _admin, user, _pool_addr) = setup_full(&env);

    let user_a_before = token_a.balance(&user);
    let user_b_before = token_b.balance(&user);
    assert_eq!(user_a_before, 100_000);
    assert_eq!(user_b_before, 0);

    let result = router.swap(&user, &10_000, &1, &true);

    assert!(result.amount_out > 0);
    assert_eq!(result.amount_in, 10_000);
    assert_eq!(result.swap_number, 1);
    assert!(result.fee_amount > 0);

    let user_a_after = token_a.balance(&user);
    let user_b_after = token_b.balance(&user);
    assert_eq!(user_a_after, 90_000);
    assert!(user_b_after > 0);
    assert_eq!(user_b_after, result.amount_out);
}

#[test]
fn test_swap_updates_count_and_volume() {
    let env = Env::default();
    env.mock_all_auths_allowing_non_root_auth();
    let (router, _ta, _tb, _pool, _admin, user, _) = setup_full(&env);

    assert_eq!(router.get_swap_count(), 0);
    assert_eq!(router.get_total_volume(), 0);

    router.swap(&user, &5_000, &1, &true);
    assert_eq!(router.get_swap_count(), 1);
    assert_eq!(router.get_total_volume(), 5_000);

    router.swap(&user, &3_000, &1, &true);
    assert_eq!(router.get_swap_count(), 2);
    assert_eq!(router.get_total_volume(), 8_000);
}

#[test]
fn test_quote_matches_swap() {
    let env = Env::default();
    env.mock_all_auths_allowing_non_root_auth();
    let (router, _ta, _tb, _pool, _admin, user, _) = setup_full(&env);

    let quoted = router.quote(&10_000, &true);
    assert!(quoted > 0);

    let result = router.swap(&user, &10_000, &1, &true);
    assert_eq!(result.amount_out, quoted);
}

#[test]
#[should_panic(expected = "slippage")]
fn test_swap_slippage_protection() {
    let env = Env::default();
    env.mock_all_auths_allowing_non_root_auth();
    let (router, _ta, _tb, _pool, _admin, user, _) = setup_full(&env);

    router.swap(&user, &10_000, &999_999_999, &true);
}

#[test]
fn test_get_fee_inter_contract() {
    let env = Env::default();
    env.mock_all_auths_allowing_non_root_auth();
    let (router, _ta, _tb, _pool, _admin, _user, _) = setup_full(&env);

    let fee = router.get_fee();
    assert_eq!(fee, 30);
}

#[test]
fn test_swap_reserves_updated() {
    let env = Env::default();
    env.mock_all_auths_allowing_non_root_auth();
    let (router, _ta, _tb, pool, _admin, user, _) = setup_full(&env);

    let (ra_before, rb_before) = pool.get_reserves();
    router.swap(&user, &10_000, &1, &true);
    let (ra_after, rb_after) = pool.get_reserves();

    assert!(ra_after > ra_before);
    assert!(rb_after < rb_before);
}
