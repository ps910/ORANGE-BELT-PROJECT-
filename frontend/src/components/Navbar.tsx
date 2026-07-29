import React from "react";
import { useStore } from "../store/useStore";

interface NavbarProps {
  activeTab: "swap" | "liquidity" | "analytics" | "history";
  setActiveTab: (tab: "swap" | "liquidity" | "analytics" | "history") => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab }) => {
  const { isConnected, publicKey, setWalletModalOpen, walletName } = useStore();

  const truncatedAddr = publicKey
    ? `${publicKey.substring(0, 4)}...${publicKey.substring(publicKey.length - 4)}`
    : null;

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-gray-800/80 backdrop-blur-xl bg-gray-950/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
        {/* Brand / Logo */}
        <div className="flex items-center gap-6">
          <div
            onClick={() => setActiveTab("swap")}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-purple-600 p-0.5 shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <div className="w-full h-full bg-gray-950 rounded-[10px] flex items-center justify-center">
                <span className="text-xl font-black gradient-text">✦</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-white tracking-tight">
                StellarSwap
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-md tracking-wider uppercase">
                PRO
              </span>
            </div>
          </div>

          {/* Navigation Pill Container */}
          <nav className="hidden md:flex items-center gap-1 bg-gray-900/80 border border-gray-800/90 p-1 rounded-2xl shadow-inner">
            {(["swap", "liquidity", "analytics", "history"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-5 py-2 text-xs font-semibold rounded-xl capitalize transition-all duration-200 ${
                  activeTab === tab
                    ? "bg-gray-800 text-white shadow-md border border-gray-700/60"
                    : "text-gray-400 hover:text-white hover:bg-gray-800/40"
                }`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>

        {/* Network & Wallet Controls */}
        <div className="flex items-center gap-3">
          {/* Testnet Badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full text-xs font-semibold tracking-wide">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Testnet</span>
          </div>

          {/* Wallet Button */}
          <button
            onClick={() => setWalletModalOpen(true)}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-lg ${
              isConnected
                ? "bg-gray-800/90 hover:bg-gray-800 border border-gray-700 text-white"
                : "bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white hover:opacity-90 hover:shadow-blue-500/25 hover:scale-[1.02]"
            }`}
          >
            {isConnected ? (
              <>
                <div className="w-2 h-2 rounded-full bg-blue-400" />
                <span>{truncatedAddr}</span>
                <span className="text-[10px] text-gray-400 font-mono">({walletName || "Freighter"})</span>
              </>
            ) : (
              <>
                <span className="text-sm">⚡</span>
                <span>Connect Wallet</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
