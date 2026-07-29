# 🌟 StellarSwap Pro – Production-Ready Stellar DEX

![Stellar Testnet](https://img.shields.io/badge/Stellar-Testnet-blue)
![Soroban SDK](https://img.shields.io/badge/Soroban--SDK-v25.3.2-purple)
![Rust](https://img.shields.io/badge/Rust-1.84+-orange)
![React](https://img.shields.io/badge/React-19-cyan)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)
![Tests](https://img.shields.io/badge/Tests-21%20Passed-emerald)

**StellarSwap Pro** is an advanced decentralized exchange (DEX) built on Stellar Soroban smart contracts. It implements an automated market maker (AMM) constant-product algorithm ($x \cdot y = k$), multi-wallet integration via `StellarWalletsKit`, real-time event streaming, and an analytics orderbook interface.

---

## 🏗️ Smart Contract Architecture & Deployed Addresses

All 3 contracts are compiled for `wasm32v1-none` and deployed on the **Stellar Testnet**:

| Contract | Target / Type | Deployed Contract ID (Stellar Testnet) | Explorer Link |
| :--- | :--- | :--- | :--- |
| **Token Contract** | SAC SAC-like Interface | `CDBWJK7HIZGHGLH472ZEBK2Y4S5E2UVBUSTF6BRPZKEVCUI5OTKC7TZZ` | [View on Stellar Lab](https://lab.stellar.org/r/testnet/contract/CDBWJK7HIZGHGLH472ZEBK2Y4S5E2UVBUSTF6BRPZKEVCUI5OTKC7TZZ) |
| **Liquidity Pool** | Constant-Product AMM | `CDT3YFP5U4E5UYACG24WZ4LKD3O3YUM73XPN2QJRPKSBIYQRQM7RSBJM` | [View on Stellar Lab](https://lab.stellar.org/r/testnet/contract/CDT3YFP5U4E5UYACG24WZ4LKD3O3YUM73XPN2QJRPKSBIYQRQM7RSBJM) |
| **Swap Router** | Inter-Contract Router | `CAYPVNO3BGPBMTYRH2BZ4INKOMSUDK37FI4PX4VTETF5EZCSQIVOJTHF` | [View on Stellar Lab](https://lab.stellar.org/r/testnet/contract/CAYPVNO3BGPBMTYRH2BZ4INKOMSUDK37FI4PX4VTETF5EZCSQIVOJTHF) |

### 🔄 Inter-Contract Communication Flow
```
┌─────────────────────────────────────────────────────────────┐
│                    React Frontend (Vite)                    │
└──────────────────────────────┬──────────────────────────────┘
                               │ StellarWalletsKit / Soroban RPC
┌──────────────────────────────▼──────────────────────────────┐
│                    Swap Router Contract                      │
│        (CAYPVNO3BGPBMTYRH2BZ4INKOMSUDK37FI4PX4VTETF5EZCS...)  │
├──────────────────────────────┬──────────────────────────────┤
│ 1. get_reserves()            │ 2. calculate_swap_amount()   │
│ 3. transfer(user -> pool)    │ 4. transfer(pool -> user)    │
│ 5. update_reserves()         │ 6. emit swap_ok event        │
└──────────────┬───────────────┴──────────────┬───────────────┘
               │                              │
┌──────────────▼───────────────┐ ┌────────────▼───────────────┐
│   Liquidity Pool Contract    │ │       Token Contract      │
│ (CDT3YFP5U4E5UYACG24WZ4...) │ │ (CDBWJK7HIZGHGLH472ZEBK...) │
└──────────────────────────────┘ └───────────────────────────┘
```

---

## ✨ Key Features

1. **Multi-Wallet Support (`StellarWalletsKit`)**: Supports Freighter, xBull, Albedo, and LOBSTR wallets with modal layering.
2. **Instant Token Swaps**: Price quote calculation with 0.3% pool fee and slippage tolerance protection.
3. **Liquidity Management**: Deposit paired assets to receive LP shares, or burn LP shares to withdraw reserves.
4. **Orderbook & Market Depth**: Real-time bids/asks spreadsheet with spread indicator and Recharts market depth chart.
5. **Real-Time Transaction Logging**: Transaction status tracking (`pending` → `success` / `fail`) with direct links to StellarExpert Explorer.
6. **Backend Event Poller**: Node.js poller reading Soroban RPC `getEvents` and broadcasting to WebSockets.
7. **CI/CD Pipeline**: GitHub Actions workflow testing Rust contracts, building WASM binaries, and verifying frontend compilation.

---

## 🛠️ Project Structure

```
stellar-dex/
├── contracts/
│   ├── token/              # Token contract (mint, burn, transfer, allowance)
│   ├── liquidity-pool/     # AMM Liquidity Pool (deposit, withdraw, shares, fee)
│   └── swap-router/        # Inter-contract swap router with slippage protection
├── frontend/
│   ├── src/
│   │   ├── components/     # SwapCard, LiquidityPanel, AnalyticsDashboard, WalletModal, Navbar
│   │   ├── config/         # Contract addresses & network constants
│   │   ├── services/       # StellarWalletsKit & Horizon/Soroban RPC client
│   │   └── store/          # Zustand global state
├── backend/
│   └── event-poller.js     # Node.js event listener & WebSocket server
└── .github/
    └── workflows/ci.yml    # GitHub Actions automated test & build pipeline
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ & `npm`
- Rust 1.84+ & `cargo`
- Stellar CLI (`25.2.0`+)

### 1. Running Smart Contract Unit & Integration Tests (21 Tests)
```bash
# Run all 21 unit and integration tests across contracts
cargo test --all
```

### 2. Building WASM Contracts
```bash
cargo build -p token --release --target wasm32v1-none
cargo build -p liquidity-pool --release --target wasm32v1-none
cargo build -p swap-router --release --target wasm32v1-none
```

### 3. Running the Frontend Locally
```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
```

### 4. Running the Backend Event Listener
```bash
cd backend
npm install
npm start
```
