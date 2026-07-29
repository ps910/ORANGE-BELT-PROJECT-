import { useState } from "react";
import { Navbar } from "./components/Navbar";
import { SwapCard } from "./components/SwapCard";
import { MetricsSection } from "./components/MetricsSection";
import { FeatureCards } from "./components/FeatureCards";
import { LiquidityPanel } from "./components/LiquidityPanel";
import { AnalyticsDashboard } from "./components/AnalyticsDashboard";
import { TransactionHistory } from "./components/TransactionHistory";
import { WalletModal } from "./components/WalletModal";
import { CONTRACT_ADDRESSES } from "./config/contracts";

export function App() {
  const [activeTab, setActiveTab] = useState<"swap" | "liquidity" | "analytics" | "history">("swap");

  return (
    <div className="min-h-screen flex flex-col justify-between selection:bg-blue-500 selection:text-white bg-gray-950">
      {/* Navigation */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "swap" && (
          <>
            <SwapCard />
            <MetricsSection />
            <FeatureCards />
          </>
        )}
        {activeTab === "liquidity" && <LiquidityPanel />}
        {activeTab === "analytics" && <AnalyticsDashboard />}
        {activeTab === "history" && <TransactionHistory />}
      </main>

      {/* Contract & Footer Information */}
      <footer className="w-full glass-panel border-t border-gray-800/80 py-6 mt-12 bg-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-gray-400">
          <div className="flex items-center gap-2">
            <span className="text-blue-400 font-bold">StellarSwap Pro</span>
            <span>•</span>
            <span>Soroban Smart Contracts Deployed on Testnet</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 font-mono text-[11px]">
            <span className="text-gray-500">Router:</span>
            <a
              href={`https://lab.stellar.org/r/testnet/contract/${CONTRACT_ADDRESSES.SWAP_ROUTER}`}
              target="_blank"
              rel="noreferrer"
              className="text-blue-400 hover:underline"
            >
              {CONTRACT_ADDRESSES.SWAP_ROUTER.substring(0, 6)}...
            </a>

            <span className="text-gray-500">Pool:</span>
            <a
              href={`https://lab.stellar.org/r/testnet/contract/${CONTRACT_ADDRESSES.LIQUIDITY_POOL}`}
              target="_blank"
              rel="noreferrer"
              className="text-blue-400 hover:underline"
            >
              {CONTRACT_ADDRESSES.LIQUIDITY_POOL.substring(0, 6)}...
            </a>

            <span className="text-gray-500">Token:</span>
            <a
              href={`https://lab.stellar.org/r/testnet/contract/${CONTRACT_ADDRESSES.TOKEN}`}
              target="_blank"
              rel="noreferrer"
              className="text-blue-400 hover:underline"
            >
              {CONTRACT_ADDRESSES.TOKEN.substring(0, 6)}...
            </a>
          </div>
        </div>
      </footer>

      {/* Global Portal Modals */}
      <WalletModal />
    </div>
  );
}

export default App;
