export const getStellarExpertTxUrl = (txHash: string): string => {
  return `https://stellar.expert/explorer/testnet/tx/${txHash}`;
};

export const getStellarLabContractUrl = (contractId: string): string => {
  return `https://lab.stellar.org/r/testnet/contract/${contractId}`;
};
