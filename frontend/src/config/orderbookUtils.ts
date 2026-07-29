export interface OrderbookDepthItem {
  price: number;
  amount: number;
  total: number;
}

export const calculateSpread = (bids: OrderbookDepthItem[], asks: OrderbookDepthItem[]) => {
  if (bids.length === 0 || asks.length === 0) return { spread: 0, pct: 0 };
  const topBid = bids[0].price;
  const topAsk = asks[0].price;
  const spread = topAsk - topBid;
  const pct = (spread / topAsk) * 100;
  return { spread: parseFloat(spread.toFixed(4)), pct: parseFloat(pct.toFixed(2)) };
};
