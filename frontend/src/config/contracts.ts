export const NETWORKS = {
  TESTNET: {
    networkPassphrase: "Test SDF Network ; September 2015",
    rpcUrl: "https://soroban-testnet.stellar.org",
    horizonUrl: "https://horizon-testnet.stellar.org",
  },
} as const;

export const CONTRACT_ADDRESSES = {
  TOKEN: "CDBWJK7HIZGHGLH472ZEBK2Y4S5E2UVBUSTF6BRPZKEVCUI5OTKC7TZZ",
  LIQUIDITY_POOL: "CDT3YFP5U4E5UYACG24WZ4LKD3O3YUM73XPN2QJRPKSBIYQRQM7RSBJM",
  SWAP_ROUTER: "CAYPVNO3BGPBMTYRH2BZ4INKOMSUDK37FI4PX4VTETF5EZCSQIVOJTHF",
} as const;

export const TOKENS = [
  {
    symbol: "XLM",
    name: "Stellar Lumens",
    address: "native",
    decimals: 7,
    logo: "https://cryptologos.cc/logos/stellar-xlm-logo.png",
  },
  {
    symbol: "USDC",
    name: "USD Coin",
    address: "CDBWJK7HIZGHGLH472ZEBK2Y4S5E2UVBUSTF6BRPZKEVCUI5OTKC7TZZ",
    decimals: 7,
    logo: "https://cryptologos.cc/logos/usd-coin-usdc-logo.png",
  },
  {
    symbol: "TEST",
    name: "Test Governance Token",
    address: "CDT3YFP5U4E5UYACG24WZ4LKD3O3YUM73XPN2QJRPKSBIYQRQM7RSBJM",
    decimals: 7,
    logo: "https://cryptologos.cc/logos/ethereum-eth-logo.png",
  },
];
