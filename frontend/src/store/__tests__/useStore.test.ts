import { describe, it, expect, beforeEach } from "vitest";
import { useStore } from "../useStore";
import { TOKENS } from "../../config/contracts";

describe("Zustand App Store", () => {
  beforeEach(() => {
    useStore.setState({
      publicKey: null,
      walletName: null,
      isConnected: false,
      amountIn: "",
      amountOut: "",
      slippage: 0.5,
      fromToken: TOKENS[0],
      toToken: TOKENS[1],
      transactions: [],
    });
  });

  it("should initialize with default state", () => {
    const state = useStore.getState();
    expect(state.isConnected).toBe(false);
    expect(state.publicKey).toBe(null);
    expect(state.slippage).toBe(0.5);
    expect(state.fromToken.symbol).toBe("XLM");
    expect(state.toToken.symbol).toBe("USDC");
  });

  it("should connect wallet and update address", async () => {
    await useStore.getState().connectWallet("freighter");
    const state = useStore.getState();
    expect(state.isConnected).toBe(true);
    expect(state.publicKey).toBeTruthy();
    expect(state.walletName).toBe("freighter");
  });

  it("should disconnect wallet", () => {
    useStore.setState({ isConnected: true, publicKey: "G123..." });
    useStore.getState().disconnectWallet();
    const state = useStore.getState();
    expect(state.isConnected).toBe(false);
    expect(state.publicKey).toBe(null);
  });

  it("should update swap input and slippage settings", () => {
    useStore.getState().setAmountIn("100");
    useStore.getState().setSlippage(1.0);
    const state = useStore.getState();
    expect(state.amountIn).toBe("100");
    expect(state.slippage).toBe(1.0);
  });

  it("should add transaction record", () => {
    const tx = {
      id: "tx-test",
      type: "SWAP" as const,
      fromSymbol: "XLM",
      toSymbol: "USDC",
      amountIn: "10",
      amountOut: "38",
      txHash: "abc123hash",
      timestamp: new Date(),
      status: "success" as const,
    };
    useStore.getState().addTransaction(tx);
    const state = useStore.getState();
    expect(state.transactions.length).toBe(1);
    expect(state.transactions[0].id).toBe("tx-test");
  });
});
