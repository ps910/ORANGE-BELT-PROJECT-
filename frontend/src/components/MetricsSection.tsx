import React from "react";

export const MetricsSection: React.FC = () => {
  const metrics = [
    { label: "Total Value Locked", value: "$33.5M", change: "+5.4%" },
    { label: "24h Volume", value: "$9.4M", change: "+12.1%" },
    { label: "Active Pairs", value: "128", change: "Soroban Pools" },
    { label: "Total Swaps", value: "1.2M", change: "Testnet Logged" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 my-8">
      {metrics.map((m, i) => (
        <div
          key={i}
          className="glass-panel p-5 rounded-2xl border border-gray-800/80 bg-gray-950/60 hover:border-gray-700/80 transition-all duration-300 group"
        >
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
            {m.label}
          </span>
          <div className="text-2xl lg:text-3xl font-extrabold text-white mt-1 group-hover:text-blue-400 transition-colors">
            {m.value}
          </div>
          <span className="text-[11px] font-medium text-emerald-400 mt-1 inline-block">
            {m.change}
          </span>
        </div>
      ))}
    </div>
  );
};
