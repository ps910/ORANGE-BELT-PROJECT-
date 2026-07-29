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
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-gray-800/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
        {/* Brand / Logo */}
        <div className="flex items-center gap-8">
          <div
            onClick={() => setActiveTab("swap")}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-purple-600 p-0.5 shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <div className="w-full h-full bg-gray-950 rounded-[10px] flex items-center justify-center">
                <span className="text-xl font-black gradient-text">✦</span>
              </div>
            </div>
            <div>
              <span className="text-lg font-bold text-white tracking-tight flex items-center gap-1.5">
                StellarSwap <span className="text-xs font-semibold px-2 py-0.5 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-full">PRO</span>
              </span>
              <span className="text-[10px] text-gray-400 block -mt-1">DEX Protocol v3.0</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 bg-gray-900/60 border border-gray-800/80 p-1 rounded-xl">
            {(["swap", "liquidity", "analytics", "history"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-xs font-semibold rounded-lg capitalize transition-all ${
                  activeTab === tab
                    ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                    : "text-gray-400 hover:text-white hover:bg-gray-800/50"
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
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Testnet</span>
          </div>

          {/* Wallet Button */}
          <button
            onClick={() => setWalletModalOpen(true)}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-all ${
              isConnected
                ? "bg-gray-800/80 hover:bg-gray-800 border border-gray-700/80 text-white shadow-sm"
                : "gradient-button text-white"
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
                <span>⚡</span>
                <span>Connect Wallet</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
