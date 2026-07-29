import React from "react";
import { useStore } from "../store/useStore";

export const TransactionHistory: React.FC = () => {
  const { transactions } = useStore();

  return (
    <div className="w-full max-w-5xl mx-auto space-y-4">
      <div className="glass-panel p-6 rounded-3xl border border-gray-800">
        <div className="flex items-center justify-between pb-4 border-b border-gray-800">
          <div>
            <h3 className="text-xl font-bold text-white">Transaction History</h3>
            <p className="text-xs text-gray-400 mt-0.5">Real-time Soroban contract event log</p>
          </div>
          <span className="px-3 py-1 bg-gray-900 border border-gray-800 text-gray-300 rounded-xl text-xs font-semibold">
            Total: {transactions.length}
          </span>
        </div>

        {transactions.length === 0 ? (
          <div className="py-12 text-center text-gray-500 text-sm">
            No transactions recorded yet. Execute a swap to see event logs.
          </div>
        ) : (
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-800/80 text-xs font-semibold text-gray-400">
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4 text-right">Explorer Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/50 text-xs">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-900/40 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-white">
                      <span className="px-2.5 py-1 bg-blue-500/10 border border-blue-500/30 text-blue-400 rounded-lg">
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-gray-200">
                      {tx.amountIn} {tx.fromSymbol} → {tx.amountOut} {tx.toSymbol}
                    </td>
                    <td className="py-3.5 px-4">
                      {tx.status === "pending" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-lg font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                          Pending
                        </span>
                      )}
                      {tx.status === "success" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-lg font-medium">
                          ✓ Success
                        </span>
                      )}
                      {tx.status === "fail" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-lg font-medium">
                          ✕ Failed
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-gray-400 font-mono">
                      {tx.timestamp.toLocaleTimeString()}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {tx.txHash !== "pending..." ? (
                        <a
                          href={`https://stellar.expert/explorer/testnet/tx/${tx.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-400 hover:text-blue-300 hover:underline font-mono"
                        >
                          {tx.txHash.substring(0, 8)}...↗
                        </a>
                      ) : (
                        <span className="text-gray-600 font-mono">Processing...</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
