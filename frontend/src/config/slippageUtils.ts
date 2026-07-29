export const calculateMinAmountOut = (amountOut: number, slippagePct: number): number => {
  const min = amountOut * (1 - slippagePct / 100);
  return parseFloat(min.toFixed(4));
};
