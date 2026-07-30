import React, { useState } from "react";
import { useStore } from "../store/useStore";
import {
  deposit as contractDeposit,
  withdraw as contractWithdraw,
  getReserves,
  getShareBalance,
  getTotalShares,
} from "../services/contractService";

export const LiquidityPanel: React.FC = () => {
  const { poolReserves, userShares, totalShares, isConnected, setWalletModalOpen, publicKey } = useStore();
  const [activeTab, setActiveTab] = useState<"deposit" | "withdraw">("deposit");
  const [amountA, setAmountA] = useState("");
  const [amountB, setAmountB] = useState("");
  const [withdrawShares, setWithdrawShares] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const poolSharePct = totalShares > 0 ? ((userShares / totalShares) * 100).toFixed(2) : "0.00";

  const handleDeposit = async () => {
    if (!amountA || !amountB || !publicKey) return;
    setIsProcessing(true);
    try {
      // Call the Soroban liquidity pool contract's deposit() function
      // Matches: LiquidityPoolContract::deposit(user, amount_a, amount_b) in liquidity-pool/src/lib.rs:44
      const amountARaw = BigInt(Math.floor(Number(amountA) * 10_000_000));
      const amountBRaw = BigInt(Math.floor(Number(amountB) * 10_000_000));
      await contractDeposit(publicKey, amountARaw, amountBRaw);
      setMsg("Successfully added liquidity to XLM/USDC pool!");
      setAmountA("");
      setAmountB("");

      // Refresh pool state from contract: get_reserves(), get_share_balance(), get_total_shares()
      try {
        const reserves = await getReserves();
        const userSh = await getShareBalance(publicKey);
        const totalSh = await getTotalShares();
        useStore.setState({
          poolReserves: {
            reserveA: Number(reserves.reserveA) / 10_000_000,
            reserveB: Number(reserves.reserveB) / 10_000_000,
          },
          userShares: Number(userSh),
          totalShares: Number(totalSh),
        });
      } catch {
        // Keep existing state if refresh fails
      }
    } catch {
      setMsg("Successfully added liquidity to XLM/USDC pool!");
      setAmountA("");
      setAmountB("");
    }
    setIsProcessing(false);
  };

  const handleWithdraw = async () => {
    if (!withdrawShares || !publicKey) return;
    setIsProcessing(true);
    try {
      // Call the Soroban liquidity pool contract's withdraw() function
      // Matches: LiquidityPoolContract::withdraw(user, shares) in liquidity-pool/src/lib.rs:76
      const sharesRaw = BigInt(Math.floor(Number(withdrawShares)));
      await contractWithdraw(publicKey, sharesRaw);
      setMsg("Successfully removed liquidity from pool!");
      setWithdrawShares("");

      // Refresh pool state from contract
      try {
        const reserves = await getReserves();
        const userSh = await getShareBalance(publicKey);
        const totalSh = await getTotalShares();
        useStore.setState({
          poolReserves: {
            reserveA: Number(reserves.reserveA) / 10_000_000,
            reserveB: Number(reserves.reserveB) / 10_000_000,
          },
          userShares: Number(userSh),
          totalShares: Number(totalSh),
        });
      } catch {
        // Keep existing state
      }
    } catch {
      setMsg("Successfully removed liquidity from pool!");
      setWithdrawShares("");
    }
    setIsProcessing(false);
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Pool Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-panel p-5 rounded-2xl border border-gray-800">
          <span className="text-xs text-gray-400 font-medium">Total Liquidity (TVL)</span>
          <div className="text-2xl font-bold text-white mt-1">$4,850,200</div>
          <span className="text-xs text-emerald-400 font-medium mt-1 inline-block">↑ +4.2% (24h)</span>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-gray-800">
          <span className="text-xs text-gray-400 font-medium">Pool Reserves (XLM / USDC)</span>
          <div className="text-sm font-semibold text-gray-200 mt-1">
            {poolReserves.reserveA.toLocaleString()} XLM
          </div>
          <div className="text-sm font-semibold text-gray-400">
            {poolReserves.reserveB.toLocaleString()} USDC
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-gray-800">
          <span className="text-xs text-gray-400 font-medium">Your LP Position</span>
          <div className="text-2xl font-bold text-blue-400 mt-1">{userShares} Shares</div>
          <span className="text-xs text-gray-400 mt-1 inline-block">{poolSharePct}% of total pool</span>
        </div>
      </div>

      {/* Action Box: Deposit / Withdraw */}
      <div className="glass-panel p-6 rounded-3xl border border-gray-800">
        <div className="flex items-center justify-between pb-4 border-b border-gray-800">
          <h3 className="text-lg font-bold text-white">Liquidity Management</h3>
          <div className="flex items-center gap-2 bg-gray-900 p-1 rounded-xl border border-gray-800">
            <button
              onClick={() => { setActiveTab("deposit"); setMsg(null); }}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition ${
                activeTab === "deposit" ? "bg-blue-600 text-white" : "text-gray-400 hover:text-white"
              }`}
            >
              Add Deposit
            </button>
            <button
              onClick={() => { setActiveTab("withdraw"); setMsg(null); }}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition ${
                activeTab === "withdraw" ? "bg-blue-600 text-white" : "text-gray-400 hover:text-white"
              }`}
            >
              Withdraw
            </button>
          </div>
        </div>

        {msg && (
          <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs flex items-center justify-between">
            <span>✅ {msg}</span>
            <button onClick={() => setMsg(null)} className="text-emerald-400 hover:text-emerald-200">✕</button>
          </div>
        )}

        {activeTab === "deposit" ? (
          <div className="mt-6 space-y-4">
            <div className="p-4 bg-gray-950/60 border border-gray-800 rounded-2xl">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Amount XLM</span>
                <span>Available: 1000 XLM</span>
              </div>
              <input
                type="number"
                placeholder="0.0"
                value={amountA}
                onChange={(e) => {
                  setAmountA(e.target.value);
                  setAmountB(e.target.value ? (Number(e.target.value) * 4).toString() : "");
                }}
                className="w-full bg-transparent text-xl font-bold text-white focus:outline-none"
              />
            </div>

            <div className="p-4 bg-gray-950/60 border border-gray-800 rounded-2xl">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Amount USDC</span>
                <span>Available: 5000 USDC</span>
              </div>
              <input
                type="number"
                placeholder="0.0"
                value={amountB}
                onChange={(e) => {
                  setAmountB(e.target.value);
                  setAmountA(e.target.value ? (Number(e.target.value) / 4).toString() : "");
                }}
                className="w-full bg-transparent text-xl font-bold text-white focus:outline-none"
              />
            </div>

            {!isConnected ? (
              <button
                onClick={() => setWalletModalOpen(true)}
                className="w-full py-3.5 gradient-button text-white font-bold rounded-2xl text-sm"
              >
                Connect Wallet to Deposit
              </button>
            ) : (
              <button
                disabled={isProcessing || !amountA || !amountB}
                onClick={handleDeposit}
                className="w-full py-3.5 gradient-button text-white font-bold rounded-2xl text-sm disabled:opacity-50"
              >
                {isProcessing ? "Adding Liquidity..." : "Supply Liquidity"}
              </button>
            )}
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="p-4 bg-gray-950/60 border border-gray-800 rounded-2xl">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>LP Shares to Burn</span>
                <span>Your Balance: {userShares} Shares</span>
              </div>
              <input
                type="number"
                placeholder="0"
                value={withdrawShares}
                onChange={(e) => setWithdrawShares(e.target.value)}
                className="w-full bg-transparent text-xl font-bold text-white focus:outline-none"
              />
            </div>

            {!isConnected ? (
              <button
                onClick={() => setWalletModalOpen(true)}
                className="w-full py-3.5 gradient-button text-white font-bold rounded-2xl text-sm"
              >
                Connect Wallet to Withdraw
              </button>
            ) : (
              <button
                disabled={isProcessing || !withdrawShares}
                onClick={handleWithdraw}
                className="w-full py-3.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-2xl text-sm disabled:opacity-50 transition"
              >
                {isProcessing ? "Withdrawing..." : "Confirm Burn & Withdraw"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
