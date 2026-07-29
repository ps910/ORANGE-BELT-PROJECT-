#!/usr/bin/env bash
set -e

echo "========================================="
echo "🚀 StellarSwap Pro - Contract Deployment Workflow"
echo "========================================="

NETWORK=${1:-testnet}
IDENTITY=${2:-deployer}

# 1. Generate & fund deployer identity
echo -e "\n1. Checking deployer identity..."
if ! stellar keys address $IDENTITY > /dev/null 2>&1; then
    echo "Generating new keypair '$IDENTITY'..."
    stellar keys generate $IDENTITY --network $NETWORK
fi
DEPLOYER_ADDR=$(stellar keys address $IDENTITY)
echo "Deployer Address: $DEPLOYER_ADDR"

echo "Funding account via Friendbot..."
curl -s "https://friendbot.stellar.org?addr=$DEPLOYER_ADDR" > /dev/null || true

# 2. Build WASM contracts
echo -e "\n2. Building WASM binaries..."
cargo build -p token --release --target wasm32v1-none
cargo build -p liquidity-pool --release --target wasm32v1-none
cargo build -p swap-router --release --target wasm32v1-none

# 3. Deploy contracts
echo -e "\n3. Deploying Token Contract..."
TOKEN_ID=$(stellar contract deploy --wasm target/wasm32v1-none/release/token.wasm --source $IDENTITY --network $NETWORK)
echo "✅ Token Contract ID: $TOKEN_ID"

echo -e "\n4. Deploying Liquidity Pool Contract..."
POOL_ID=$(stellar contract deploy --wasm target/wasm32v1-none/release/liquidity_pool.wasm --source $IDENTITY --network $NETWORK)
echo "✅ Liquidity Pool Contract ID: $POOL_ID"

echo -e "\n5. Deploying Swap Router Contract..."
ROUTER_ID=$(stellar contract deploy --wasm target/wasm32v1-none/release/swap_router.wasm --source $IDENTITY --network $NETWORK)
echo "✅ Swap Router Contract ID: $ROUTER_ID"

echo -e "\n========================================="
echo "🎉 All contracts deployed successfully to $NETWORK!"
echo "Token:  $TOKEN_ID"
echo "Pool:   $POOL_ID"
echo "Router: $ROUTER_ID"
echo "========================================="
