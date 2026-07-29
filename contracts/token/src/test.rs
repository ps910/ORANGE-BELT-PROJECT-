#![cfg(test)]
use crate::{TokenContract, TokenContractClient};
use soroban_sdk::{testutils::Address as _, Address, Env, String};

fn setup(env: &Env) -> (TokenContractClient, Address, Address, Address) {
    let id = env.register(TokenContract, ());
    let client = TokenContractClient::new(env, &id);
    let admin = Address::generate(env);
    let user1 = Address::generate(env);
    let user2 = Address::generate(env);
    client.initialize(&admin, &String::from_str(env, "Test Token"), &String::from_str(env, "TST"), &7);
    (client, admin, user1, user2)
}

#[test]
fn test_initialize() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, _, _) = setup(&env);
    assert_eq!(c.name(), String::from_str(&env, "Test Token"));
    assert_eq!(c.symbol(), String::from_str(&env, "TST"));
    assert_eq!(c.decimals(), 7);
    assert_eq!(c.total_supply(), 0);
}

#[test]
fn test_mint() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, u1, _) = setup(&env);
    c.mint(&u1, &1_000_000_000);
    assert_eq!(c.balance(&u1), 1_000_000_000);
    assert_eq!(c.total_supply(), 1_000_000_000);
}

#[test]
fn test_burn() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, u1, _) = setup(&env);
    c.mint(&u1, &1_000_000_000);
    c.burn(&u1, &400_000_000);
    assert_eq!(c.balance(&u1), 600_000_000);
    assert_eq!(c.total_supply(), 600_000_000);
}

#[test]
fn test_transfer() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, u1, u2) = setup(&env);
    c.mint(&u1, &1_000_000_000);
    c.transfer(&u1, &u2, &300_000_000);
    assert_eq!(c.balance(&u1), 700_000_000);
    assert_eq!(c.balance(&u2), 300_000_000);
}

#[test]
fn test_allowance_and_transfer_from() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, u1, u2) = setup(&env);
    let spender = Address::generate(&env);
    c.mint(&u1, &1_000_000_000);
    c.approve(&u1, &spender, &500_000_000);
    assert_eq!(c.allowance(&u1, &spender), 500_000_000);
    c.transfer_from(&spender, &u1, &u2, &200_000_000);
    assert_eq!(c.balance(&u1), 800_000_000);
    assert_eq!(c.balance(&u2), 200_000_000);
    assert_eq!(c.allowance(&u1, &spender), 300_000_000);
}

#[test]
#[should_panic(expected = "insufficient balance")]
fn test_transfer_insufficient() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, u1, u2) = setup(&env);
    c.mint(&u1, &100);
    c.transfer(&u1, &u2, &200);
}

#[test]
#[should_panic(expected = "allowance exceeded")]
fn test_transfer_from_exceeds_allowance() {
    let env = Env::default();
    env.mock_all_auths();
    let (c, _, u1, u2) = setup(&env);
    let spender = Address::generate(&env);
    c.mint(&u1, &1_000);
    c.approve(&u1, &spender, &100);
    c.transfer_from(&spender, &u1, &u2, &200);
}
