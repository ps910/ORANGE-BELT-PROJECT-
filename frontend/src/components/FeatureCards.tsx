import React from "react";

export const FeatureCards: React.FC = () => {
  const features = [
    {
      title: "Instant Swaps",
      desc: "Fast constant-product AMM algorithm powered by Stellar Soroban smart contracts.",
      icon: "⚡",
      color: "from-blue-500/20 to-cyan-500/20 border-blue-500/30 text-blue-400",
    },
    {
      title: "Deep Liquidity",
      desc: "Earn LP token shares by providing dual-asset reserves to liquidity pools.",
      icon: "💧",
      color: "from-purple-500/20 to-indigo-500/20 border-purple-500/30 text-purple-400",
    },
    {
      title: "Slippage Protection",
      desc: "Enforced min-amount-out checks directly inside the swap-router smart contract.",
      icon: "🛡️",
      color: "from-emerald-500/20 to-teal-500/20 border-emerald-500/30 text-emerald-400",
    },
    {
      title: "Live Event Stream",
      desc: "Node.js event poller listening to Soroban RPC getEvents with instant WebSocket feeds.",
      icon: "📡",
      color: "from-amber-500/20 to-orange-500/20 border-amber-500/30 text-amber-400",
    },
  ];

  return (
    <div className="my-12 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">
            Why StellarSwap Pro
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Enterprise-grade decentralized trading infrastructure built on Soroban
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {features.map((f, i) => (
          <div
            key={i}
            className="glass-panel p-6 rounded-2xl border border-gray-800/80 bg-gray-950/60 hover:border-gray-700/80 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
          >
            <div>
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-tr ${f.color} border flex items-center justify-center text-xl mb-4 shadow-md`}>
                {f.icon}
              </div>
              <h3 className="text-base font-bold text-white mb-2">{f.title}</h3>
              <p className="text-xs text-gray-400 leading-relaxed">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
