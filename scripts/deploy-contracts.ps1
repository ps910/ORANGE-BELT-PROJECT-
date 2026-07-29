# Script to build and deploy Soroban smart contracts to Stellar Testnet
param (
    [string]$Network = "testnet",
    [string]$Identity = "deployer"
)

$ErrorActionPreference = "Stop"

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "🚀 StellarSwap Pro - Contract Deployment Workflow" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# 1. Generate & fund deployer identity if needed
Write-Host "`n1. Checking deployer identity..." -ForegroundColor Yellow
$deployerAddr = stellar keys address $Identity 2>$null
if (-not $deployerAddr) {
    Write-Host "Generating new keypair '$Identity'..." -ForegroundColor Gray
    stellar keys generate $Identity --network $Network
    $deployerAddr = stellar keys address $Identity
}
Write-Host "Deployer Address: $deployerAddr" -ForegroundColor Green

Write-Host "Funding account via Friendbot..." -ForegroundColor Gray
try {
    Invoke-WebRequest -Uri "https://friendbot.stellar.org?addr=$deployerAddr" -UseBasicParsing | Out-Null
} catch {
    Write-Host "Friendbot note: Account already funded or active." -ForegroundColor Gray
}

# 2. Build WASM contracts
Write-Host "`n2. Building optimized WASM binaries..." -ForegroundColor Yellow
$env:LIB = "C:\Program Files (x86)\Windows Kits\10\Lib\10.0.26100.0\um\x64;C:\Program Files (x86)\Windows Kits\10\Lib\10.0.26100.0\ucrt\x64;C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Tools\MSVC\14.44.35207\lib\x64"

cargo build -p token --release --target wasm32v1-none
cargo build -p liquidity-pool --release --target wasm32v1-none
cargo build -p swap-router --release --target wasm32v1-none

# 3. Deploy Token Contract
Write-Host "`n3. Deploying Token Contract..." -ForegroundColor Yellow
$tokenContractId = stellar contract deploy --wasm target/wasm32v1-none/release/token.wasm --source $Identity --network $Network
Write-Host "✅ Token Contract ID: $tokenContractId" -ForegroundColor Green

# 4. Deploy Liquidity Pool Contract
Write-Host "`n4. Deploying Liquidity Pool Contract..." -ForegroundColor Yellow
$poolContractId = stellar contract deploy --wasm target/wasm32v1-none/release/liquidity_pool.wasm --source $Identity --network $Network
Write-Host "✅ Liquidity Pool Contract ID: $poolContractId" -ForegroundColor Green

# 5. Deploy Swap Router Contract
Write-Host "`n5. Deploying Swap Router Contract..." -ForegroundColor Yellow
$routerContractId = stellar contract deploy --wasm target/wasm32v1-none/release/swap_router.wasm --source $Identity --network $Network
Write-Host "✅ Swap Router Contract ID: $routerContractId" -ForegroundColor Green

Write-Host "`n=========================================" -ForegroundColor Cyan
Write-Host "🎉 All contracts deployed successfully to $Network!" -ForegroundColor Green
Write-Host "Token: $tokenContractId" -ForegroundColor White
Write-Host "Pool:  $poolContractId" -ForegroundColor White
Write-Host "Router: $routerContractId" -ForegroundColor White
Write-Host "=========================================" -ForegroundColor Cyan
