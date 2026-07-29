# 🌟 StellarSwap Pro – Production-Ready Stellar DEX

![Stellar Testnet](https://img.shields.io/badge/Stellar-Testnet-blue)
![Soroban SDK](https://img.shields.io/badge/Soroban--SDK-v25.3.2-purple)
![Rust](https://img.shields.io/badge/Rust-1.84+-orange)
![React](https://img.shields.io/badge/React-19-cyan)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)
![Tests](https://img.shields.io/badge/Tests-26%20Passed-emerald)

**StellarSwap Pro** is a production-grade decentralized exchange (DEX) dApp built on Stellar Soroban smart contracts. It implements an automated market maker (AMM) constant-product algorithm ($x \cdot y = k$), multi-wallet integration via `StellarWalletsKit`, real-time event streaming, and an analytics orderbook interface matching Figma specifications.

---

## 🎯 Full Compliance with Level 3 Requirements

| Requirement | Implementation & Proof | Status |
| :--- | :--- | :---: |
| **1. Advanced Smart Contract Development** | 3 Soroban contracts (`token`, `liquidity-pool`, `swap-router`) written in Rust with SAC interface, constant product AMM ($x \cdot y = k$), and LP share token minting/burning. | ✅ |
| **2. Inter-Contract Communication** | `swap-router` performs cross-contract invocations (`get_reserves`, `calculate_swap_amount`, `transfer`, `update_reserves`) to `liquidity-pool` and `token` contracts. | ✅ |
| **3. Event Streaming & Real-Time Updates** | Node.js backend poller (`backend/event-poller.js`) subscribing to Soroban RPC `getEvents` and broadcasting via WebSocket (`ws://localhost:8080`). | ✅ |
| **4. CI/CD Pipeline Setup** | GitHub Actions workflow (`.github/workflows/ci.yml`) automatically testing contracts (`cargo test`), building WASM, and testing/building frontend on every push/PR. | ✅ |
| **5. Deployment Workflow** | Automated PowerShell (`scripts/deploy-contracts.ps1`) and Bash (`scripts/deploy-contracts.sh`) scripts for key generation, friendbot funding, WASM compilation, and testnet deployment. | ✅ |
| **6. Mobile Responsive Frontend** | Built with React 19 + Vite + Tailwind CSS v4 featuring responsive pill navigation, glassmorphism UI, and fluid layout scaling. | ✅ |
| **7. Error Handling & Loading States** | Full error boundary protection: slippage protection panics, wallet connection fallbacks, active loading spinners, and insufficient balance warnings. | ✅ |
| **8. Writing Tests (Contracts & Frontend)** | **26 Automated Tests**: 21 Soroban contract unit & integration tests (`cargo test --all`) + 5 Frontend Vitest unit tests (`npm run test`). | ✅ |
| **9. Production-Ready Architecture** | Modular directory structure, Zustand state management, type-safe contract interfaces, and zero-warning production builds. | ✅ |
| **10. Documentation & Presentation** | Complete [README.md](file:///c:/Users/pramo/Pictures/stellar-dex/README.md), [walkthrough.md](file:///c:/Users/pramo/.gemini/antigravity-ide/brain/49f4a8fa-5633-428e-a708-18e960ceea0e/walkthrough.md), test execution logs, and UI screenshots. | ✅ |

---

## 📜 Deployed Smart Contract Addresses (Stellar Testnet)

| Contract | Target / Type | Deployed Contract ID (Stellar Testnet) | Explorer Link |
| :--- | :--- | :--- | :--- |
| **Token Contract** | SAC-like Interface | `CDBWJK7HIZGHGLH472ZEBK2Y4S5E2UVBUSTF6BRPZKEVCUI5OTKC7TZZ` | [View on Stellar Lab](https://lab.stellar.org/r/testnet/contract/CDBWJK7HIZGHGLH472ZEBK2Y4S5E2UVBUSTF6BRPZKEVCUI5OTKC7TZZ) |
| **Liquidity Pool** | Constant-Product AMM | `CDT3YFP5U4E5UYACG24WZ4LKD3O3YUM73XPN2QJRPKSBIYQRQM7RSBJM` | [View on Stellar Lab](https://lab.stellar.org/r/testnet/contract/CDT3YFP5U4E5UYACG24WZ4LKD3O3YUM73XPN2QJRPKSBIYQRQM7RSBJM) |
| **Swap Router** | Inter-Contract Router | `CAYPVNO3BGPBMTYRH2BZ4INKOMSUDK37FI4PX4VTETF5EZCSQIVOJTHF` | [View on Stellar Lab](https://lab.stellar.org/r/testnet/contract/CAYPVNO3BGPBMTYRH2BZ4INKOMSUDK37FI4PX4VTETF5EZCSQIVOJTHF) |

---

## 🔄 Inter-Contract Architecture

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

## 🧪 Testing Suites (26/26 Passed)

### 1. Smart Contract Test Suite (`21 Passed`)
```bash
cargo test --all
```
- **Token Contract**: 7 unit tests (init, mint, burn, transfer, allowance, panics)
- **Liquidity Pool**: 8 unit tests (init, deposit, proportional ratio, withdraw, AMM math, panics)
- **Swap Router**: 6 integration tests (full inter-contract swaps, slippage protection, reserves update)

### 2. Frontend Test Suite (`5 Passed`)
```bash
cd frontend
npm run test
```
- **Zustand App Store**: 5 unit tests (initialization, wallet connection, disconnection, slippage updates, transaction logging)

---

## 🚀 Running the Project

### 1. Execute Contract Deployment Script
```bash
# PowerShell
./scripts/deploy-contracts.ps1

# Bash
./scripts/deploy-contracts.sh
```

### 2. Start Frontend App
```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
```

### 3. Start Backend Event Listener & Streaming Server
```bash
cd backend
npm install
npm start
```
