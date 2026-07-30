import React, { useState, useEffect } from "react";
import { useStore } from "../store/useStore";
import { TOKENS } from "../config/contracts";
import { getQuote } from "../services/stellar";
// contractService.getQuote() is called indirectly via stellar.ts → contractService
// Matches: SwapRouterContract::quote(amount_in, is_a_to_b) in swap-router/src/lib.rs:140
import { getRouterFee } from "../services/contractService";

export const SwapCard: React.FC = () => {
  const {
    fromToken,
    toToken,
    amountIn,
    amountOut,
    slippage,
    setFromToken,
    setToToken,
    setAmountIn,
    setAmountOut,
    setSlippage,
    isConnected,
    isSwapping,
    executeSwap,
    setWalletModalOpen,
    balances,
  } = useStore();

  const [showSettings, setShowSettings] = useState(false);
  const [feeQuote, setFeeQuote] = useState(0);

  // Calculate live quotes
  useEffect(() => {
    if (!amountIn || isNaN(Number(amountIn)) || Number(amountIn) <= 0) {
      setAmountOut("");
      setFeeQuote(0);
      return;
    }

    const timer = setTimeout(async () => {
      const isAToB = fromToken.symbol === "XLM";
      const q = await getQuote(Number(amountIn), isAToB);
      setAmountOut(q.amountOut.toString());
      setFeeQuote(q.fee);
    }, 200);

    return () => clearTimeout(timer);
  }, [amountIn, fromToken, toToken]);

  const handleSwitchTokens = () => {
    const temp = fromToken;
    setFromToken(toToken);
    setToToken(temp);
    setAmountIn("");
    setAmountOut("");
  };

  const getBalance = (symbol: string) => {
    const found = balances.find((b) => b.symbol === symbol);
    return found ? found.balance : "0.00";
  };

  return (
    <div className="w-full">
      {/* Hero Outer Wrapper with Figma Mesh Gradient */}
      <div className="relative w-full rounded-3xl p-6 sm:p-10 border border-gray-800/80 bg-gray-950/90 shadow-2xl overflow-hidden mb-8">
        {/* Background Glowing Gradients matching Figma Thumbnail */}
        <div className="absolute top-0 left-0 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-xl mx-auto">
          {/* Card Header */}
          <div className="flex items-center justify-between pb-4 border-b border-gray-800/80">
            <div>
              <h2 className="text-2xl font-bold text-white tracking-wide">Swap Tokens</h2>
              <p className="text-xs text-gray-400 mt-1">Instant decentralized exchange on Soroban</p>
            </div>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className={`p-2.5 rounded-xl border transition ${
                showSettings
                  ? "bg-blue-600/20 border-blue-500/50 text-blue-400"
                  : "bg-gray-900/80 border-gray-800 text-gray-400 hover:text-white"
              }`}
            >
              ⚙️
            </button>
          </div>

          {/* Slippage Settings Panel */}
          {showSettings && (
            <div className="my-4 p-4 bg-gray-900/90 border border-gray-800 rounded-2xl space-y-3">
              <div className="flex items-center justify-between text-xs text-gray-300">
                <span className="font-semibold">Slippage Tolerance</span>
                <span className="text-blue-400 font-mono">{slippage}%</span>
              </div>
              <div className="flex items-center gap-2">
                {[0.1, 0.5, 1.0].map((val) => (
                  <button
                    key={val}
                    onClick={() => setSlippage(val)}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border transition ${
                      slippage === val
                        ? "bg-blue-600 border-blue-500 text-white"
                        : "bg-gray-800/50 border-gray-700/50 text-gray-400 hover:text-white"
                    }`}
                  >
                    {val}%
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Pay Section */}
          <div className="mt-6 space-y-3">
            <div className="p-4 bg-gray-900/70 border border-gray-800/90 rounded-2xl space-y-2 hover:border-gray-700/80 transition-colors">
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>You Pay</span>
                <span>Balance: {getBalance(fromToken.symbol)}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <input
                  type="number"
                  placeholder="0.0"
                  value={amountIn}
                  onChange={(e) => setAmountIn(e.target.value)}
                  className="w-full bg-transparent text-2xl font-bold text-white placeholder-gray-600 focus:outline-none"
                />
                <select
                  value={fromToken.symbol}
                  onChange={(e) => {
                    const selected = TOKENS.find((t) => t.symbol === e.target.value);
                    if (selected) setFromToken(selected);
                  }}
                  className="bg-gray-800 border border-gray-700 text-white font-semibold text-sm rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
                >
                  {TOKENS.map((t) => (
                    <option key={t.symbol} value={t.symbol} disabled={t.symbol === toToken.symbol}>
                      {t.symbol}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Switch Button */}
            <div className="flex justify-center -my-2 relative z-10">
              <button
                onClick={handleSwitchTokens}
                className="p-3 bg-gray-900 hover:bg-gray-800 border border-gray-700/80 rounded-2xl text-blue-400 shadow-xl hover:rotate-180 transition-all duration-300"
              >
                ↓
              </button>
            </div>

            {/* Receive Section */}
            <div className="p-4 bg-gray-900/70 border border-gray-800/90 rounded-2xl space-y-2 hover:border-gray-700/80 transition-colors">
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>You Receive</span>
                <span>Balance: {getBalance(toToken.symbol)}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <input
                  type="text"
                  readOnly
                  placeholder="0.0"
                  value={amountOut}
                  className="w-full bg-transparent text-2xl font-bold text-gray-300 placeholder-gray-600 focus:outline-none"
                />
                <select
                  value={toToken.symbol}
                  onChange={(e) => {
                    const selected = TOKENS.find((t) => t.symbol === e.target.value);
                    if (selected) setToToken(selected);
                  }}
                  className="bg-gray-800 border border-gray-700 text-white font-semibold text-sm rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
                >
                  {TOKENS.map((t) => (
                    <option key={t.symbol} value={t.symbol} disabled={t.symbol === fromToken.symbol}>
                      {t.symbol}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Swap Details Summary */}
          {amountIn && Number(amountIn) > 0 && (
            <div className="mt-4 p-3 bg-gray-900/60 border border-gray-800/80 rounded-xl space-y-1.5 text-xs text-gray-400">
              <div className="flex justify-between">
                <span>Exchange Rate</span>
                <span className="font-mono text-gray-200">
                  1 {fromToken.symbol} ≈ {(Number(amountOut) / Number(amountIn)).toFixed(4)} {toToken.symbol}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Fee (0.3%)</span>
                <span className="font-mono text-gray-200">{feeQuote} {fromToken.symbol}</span>
              </div>
              <div className="flex justify-between">
                <span>Slippage Protection</span>
                <span className="font-mono text-emerald-400">{slippage}%</span>
              </div>
            </div>
          )}

          {/* Action Button */}
          <div className="mt-6">
            {!isConnected ? (
              <button
                onClick={() => setWalletModalOpen(true)}
                className="w-full py-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:opacity-90 text-white font-bold text-base rounded-2xl shadow-lg transition-transform"
              >
                Connect Wallet to Swap
              </button>
            ) : (
              <button
                disabled={isSwapping || !amountIn || Number(amountIn) <= 0}
                onClick={executeSwap}
                className="w-full py-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:opacity-90 text-white font-bold text-base rounded-2xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-transform"
              >
                {isSwapping ? (
                  <div className="flex items-center justify-center gap-2">
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Processing Swap...</span>
                  </div>
                ) : (
                  `Swap ${fromToken.symbol} for ${toToken.symbol}`
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
