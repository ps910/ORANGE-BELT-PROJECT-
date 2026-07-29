import React from "react";
import ReactDOM from "react-dom";
import { useStore } from "../store/useStore";

const WALLETS = [
  {
    id: "freighter",
    name: "Freighter Wallet",
    desc: "Official Stellar browser extension wallet",
    icon: "https://www.freighter.app/favicon.ico",
    popular: true,
  },
  {
    id: "xbull",
    name: "xBull Wallet",
    desc: "Powerful Web3 wallet built for Stellar & Soroban",
    icon: "https://xbull.app/icon.png",
    popular: false,
  },
  {
    id: "albedo",
    name: "Albedo",
    desc: "Web-based web3 identity & secret key signer",
    icon: "https://albedo.link/favicon.ico",
    popular: false,
  },
  {
    id: "lobstr",
    name: "LOBSTR Wallet",
    desc: "Mobile & web asset wallet for Stellar ecosystem",
    icon: "https://lobstr.co/favicon.ico",
    popular: false,
  },
];

export const WalletModal: React.FC = () => {
  const {
    isWalletModalOpen,
    setWalletModalOpen,
    connectWallet,
    disconnectWallet,
    isConnecting,
    walletError,
    publicKey,
    isConnected,
    walletName,
  } = useStore();

  if (!isWalletModalOpen) return null;

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md transition-opacity">
      <div
        className="glass-panel relative w-full max-w-md p-6 rounded-2xl border border-gray-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glow backdrop decorative gradient */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-800">
          <div>
            <h3 className="text-xl font-bold text-white tracking-wide">
              {isConnected ? "Wallet Connected" : "Connect a Wallet"}
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              {isConnected
                ? "Manage your connected Stellar account"
                : "Select your preferred Stellar wallet to start trading"}
            </p>
          </div>
          <button
            onClick={() => setWalletModalOpen(false)}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800/60 rounded-lg transition"
          >
            ✕
          </button>
        </div>

        {/* Error Banner */}
        {walletError && (
          <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-center gap-2">
            <span>⚠️</span>
            <p className="flex-1">{walletError}</p>
          </div>
        )}

        {/* Connected View */}
        {isConnected ? (
          <div className="py-6 space-y-4">
            <div className="p-4 bg-gray-900/60 border border-gray-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>Active Provider</span>
                <span className="font-semibold text-blue-400">{walletName || "Freighter"}</span>
              </div>
              <div className="text-xs text-gray-400">Public Key</div>
              <div className="p-2.5 bg-black/40 border border-gray-800 rounded-lg font-mono text-xs text-gray-200 break-all flex items-center justify-between">
                <span>{publicKey}</span>
                <button
                  onClick={() => navigator.clipboard.writeText(publicKey || "")}
                  className="ml-2 text-blue-400 hover:text-blue-300 text-xs shrink-0"
                >
                  Copy
                </button>
              </div>
            </div>

            <button
              onClick={() => {
                disconnectWallet();
                setWalletModalOpen(false);
              }}
              className="w-full py-3 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 font-semibold rounded-xl text-sm transition"
            >
              Disconnect Wallet
            </button>
          </div>
        ) : (
          /* Wallet Selection Options */
          <div className="py-4 space-y-2.5">
            {WALLETS.map((w) => (
              <button
                key={w.id}
                disabled={isConnecting}
                onClick={() => connectWallet(w.id)}
                className="w-full p-3.5 glass-panel-interactive rounded-xl flex items-center justify-between text-left group disabled:opacity-50"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-gray-800/80 border border-gray-700/50 flex items-center justify-center p-2 group-hover:scale-105 transition-transform">
                    <img
                      src={w.icon}
                      alt={w.name}
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white group-hover:text-blue-400 transition-colors">
                        {w.name}
                      </span>
                      {w.popular && (
                        <span className="px-2 py-0.5 text-[10px] font-medium bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded-full">
                          Popular
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{w.desc}</p>
                  </div>
                </div>
                <span className="text-gray-500 group-hover:text-blue-400 group-hover:translate-x-0.5 transition">
                  →
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Modal Footer */}
        <div className="pt-3 border-t border-gray-800/60 text-center">
          <p className="text-[11px] text-gray-500">
            By connecting a wallet, you agree to StellarSwap's Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
};
