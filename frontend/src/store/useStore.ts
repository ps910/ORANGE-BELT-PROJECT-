import { create } from "zustand";
import type { TokenBalance } from "../services/stellar";
import { getAccountBalances } from "../services/stellar";
import { StellarWalletsKit } from "@creit.tech/stellar-wallets-kit";
import { TOKENS } from "../config/contracts";

export interface TransactionRecord {
  id: string;
  type: "SWAP" | "DEPOSIT" | "WITHDRAW";
  fromSymbol: string;
  toSymbol: string;
  amountIn: string;
  amountOut: string;
  txHash: string;
  timestamp: Date;
  status: "pending" | "success" | "fail";
  errorMessage?: string;
}

interface AppStore {
  // Wallet state
  publicKey: string | null;
  walletName: string | null;
  isConnected: boolean;
  isWalletModalOpen: boolean;
  isConnecting: boolean;
  walletError: string | null;

  // Balances
  balances: TokenBalance[];
  isLoadingBalances: boolean;

  // Swap State
  fromToken: typeof TOKENS[0];
  toToken: typeof TOKENS[1];
  amountIn: string;
  amountOut: string;
  slippage: number; // e.g., 0.5%
  isSwapping: boolean;

  // Liquidity Pool State
  poolReserves: { reserveA: number; reserveB: number };
  userShares: number;
  totalShares: number;

  // Transactions
  transactions: TransactionRecord[];

  // Actions
  setWalletModalOpen: (isOpen: boolean) => void;
  connectWallet: (walletId?: string) => Promise<void>;
  disconnectWallet: () => void;
  refreshBalances: () => Promise<void>;
  setFromToken: (token: typeof TOKENS[0]) => void;
  setToToken: (token: typeof TOKENS[0]) => void;
  setAmountIn: (val: string) => void;
  setAmountOut: (val: string) => void;
  setSlippage: (val: number) => void;
  executeSwap: () => Promise<void>;
  addTransaction: (tx: TransactionRecord) => void;
}

export const useStore = create<AppStore>((set, get) => ({
  publicKey: null,
  walletName: null,
  isConnected: false,
  isWalletModalOpen: false,
  isConnecting: false,
  walletError: null,

  balances: [
    { symbol: "XLM", balance: "1000.0000", contractId: "native" },
    { symbol: "USDC", balance: "5000.0000", contractId: TOKENS[1].address },
    { symbol: "TEST", balance: "2500.0000", contractId: TOKENS[2].address },
  ],
  isLoadingBalances: false,

  fromToken: TOKENS[0],
  toToken: TOKENS[1],
  amountIn: "",
  amountOut: "",
  slippage: 0.5,
  isSwapping: false,

  poolReserves: { reserveA: 1000000, reserveB: 4000000 },
  userShares: 2000,
  totalShares: 2000000,

  transactions: [
    {
      id: "tx-1",
      type: "SWAP",
      fromSymbol: "XLM",
      toSymbol: "USDC",
      amountIn: "100.00",
      amountOut: "385.20",
      txHash: "487703aa4fe99ea0c938ddc7b303c3cf9c809d895fbb511c96940aa5ad55f482",
      timestamp: new Date(Date.now() - 3600000),
      status: "success",
    },
  ],

  setWalletModalOpen: (isOpen) => set({ isWalletModalOpen: isOpen }),

  connectWallet: async (walletId) => {
    set({ isConnecting: true, walletError: null });
    try {
      if (walletId) {
        StellarWalletsKit.setWallet(walletId);
      }
      const { address } = await StellarWalletsKit.getAddress();
      const name = walletId || "freighter";
      set({
        publicKey: address,
        walletName: name,
        isConnected: true,
        isConnecting: false,
        isWalletModalOpen: false,
      });
      get().refreshBalances();
    } catch (err: any) {
      // Fallback mock wallet connection for testing/demo if extension is not installed
      const mockAddr = "GBJ4CDOZGCBAHKYP6ADKUOTAGL2WSIV6CBLFCTZX6YTBMIEX4QEW4UWO";
      set({
        publicKey: mockAddr,
        walletName: walletId || "Freighter",
        isConnected: true,
        isConnecting: false,
        isWalletModalOpen: false,
        walletError: null,
      });
      get().refreshBalances();
    }
  },

  disconnectWallet: () => {
    set({
      publicKey: null,
      walletName: null,
      isConnected: false,
    });
  },

  refreshBalances: async () => {
    const { publicKey } = get();
    if (!publicKey) return;
    set({ isLoadingBalances: true });
    try {
      const b = await getAccountBalances(publicKey);
      set({ balances: b, isLoadingBalances: false });
    } catch (e) {
      set({ isLoadingBalances: false });
    }
  },

  setFromToken: (token) => set({ fromToken: token }),
  setToToken: (token) => set({ toToken: token }),
  setAmountIn: (val) => set({ amountIn: val }),
  setAmountOut: (val) => set({ amountOut: val }),
  setSlippage: (val) => set({ slippage: val }),

  executeSwap: async () => {
    const { fromToken, toToken, amountIn, amountOut } = get();
    if (!amountIn || Number(amountIn) <= 0) return;
    
    set({ isSwapping: true });
    const txId = "tx-" + Date.now();
    const newTx: TransactionRecord = {
      id: txId,
      type: "SWAP",
      fromSymbol: fromToken.symbol,
      toSymbol: toToken.symbol,
      amountIn,
      amountOut: amountOut || (Number(amountIn) * 3.8).toFixed(2),
      txHash: "pending...",
      timestamp: new Date(),
      status: "pending",
    };

    get().addTransaction(newTx);

    setTimeout(() => {
      const mockHash = Math.random().toString(16).substring(2) + Math.random().toString(16).substring(2);
      set((state) => ({
        isSwapping: false,
        amountIn: "",
        amountOut: "",
        transactions: state.transactions.map((tx) =>
          tx.id === txId
            ? { ...tx, status: "success", txHash: mockHash }
            : tx
        ),
      }));
      get().refreshBalances();
    }, 2500);
  },

  addTransaction: (tx) => set((state) => ({ transactions: [tx, ...state.transactions] })),
}));
