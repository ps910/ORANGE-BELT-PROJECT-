#![cfg(test)]
use crate::{LiquidityPoolContract, LiquidityPoolContractClient};
use soroban_sdk::{testutils::Address as _, Address, Env};

fn setup(env: &Env) -> (LiquidityPoolContractClient, Address, Address) {
    let id = env.register(LiquidityPoolContract, ());
    let client = LiquidityPoolContractClient::new(env, &id);
    let admin = Address::generate(env);
    let token_a = Address::generate(env);
    let token_b = Address::generate(env);
    let user = Address::generate(env);
    client.initialize(&admin, &token_a, &token_b, &30);
    (client, admin, user)
}

#[test]
fn test_initialize_pool() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, _) = setup(&env);
    let (ra, rb) = c.get_reserves();
    assert_eq!(ra, 0);
    assert_eq!(rb, 0);
    assert_eq!(c.get_fee_bps(), 30);
    assert_eq!(c.get_total_shares(), 0);
}

#[test]
fn test_initial_deposit() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, user) = setup(&env);
    let shares = c.deposit(&user, &1_000_000, &4_000_000);
    assert_eq!(shares, 2_000_000); // sqrt(1M * 4M) = 2M
    let (ra, rb) = c.get_reserves();
    assert_eq!(ra, 1_000_000);
    assert_eq!(rb, 4_000_000);
    assert_eq!(c.get_share_balance(&user), 2_000_000);
}

#[test]
fn test_proportional_deposit() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, user) = setup(&env);
    let user2 = Address::generate(&env);
    c.deposit(&user, &1_000_000, &4_000_000);
    let shares = c.deposit(&user2, &500_000, &2_000_000);
    assert_eq!(shares, 1_000_000);
    let (ra, rb) = c.get_reserves();
    assert_eq!(ra, 1_500_000);
    assert_eq!(rb, 6_000_000);
}

#[test]
fn test_withdraw() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, user) = setup(&env);
    c.deposit(&user, &1_000_000, &4_000_000);
    let total = c.get_total_shares();
    let (a, b) = c.withdraw(&user, &(total / 2));
    assert_eq!(a, 500_000);
    assert_eq!(b, 2_000_000);
    let (ra, rb) = c.get_reserves();
    assert_eq!(ra, 500_000);
    assert_eq!(rb, 2_000_000);
}

#[test]
fn test_swap_calculation_with_fee() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, _) = setup(&env);
    // 0.3% fee, constant product
    let out = c.calculate_swap_amount(&100_000, &1_000_000, &4_000_000);
    assert!(out > 0);
    assert!(out < 400_000); // less than proportional due to AMM curve + fee
}

#[test]
#[should_panic(expected = "insufficient shares")]
fn test_withdraw_insufficient() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, user) = setup(&env);
    c.deposit(&user, &1_000_000, &4_000_000);
    c.withdraw(&user, &999_000_000_000);
}

#[test]
#[should_panic(expected = "amounts must be positive")]
fn test_deposit_zero() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, user) = setup(&env);
    c.deposit(&user, &0, &1_000_000);
}

#[test]
fn test_update_reserves() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, user) = setup(&env);
    c.deposit(&user, &1_000_000, &4_000_000);
    c.update_reserves(&2_000_000, &3_000_000);
    let (ra, rb) = c.get_reserves();
    assert_eq!(ra, 2_000_000);
    assert_eq!(rb, 3_000_000);
}
