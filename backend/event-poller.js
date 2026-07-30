const {
  rpc,
  Contract,
  TransactionBuilder,
  Networks,
  Account,
  scValToNative,
} = require("@stellar/stellar-sdk");
const { WebSocketServer } = require("ws");

const RPC_URL = "https://soroban-testnet.stellar.org";
const NETWORK_PASSPHRASE = Networks.TESTNET;
const ROUTER_CONTRACT_ID = "CAYPVNO3BGPBMTYRH2BZ4INKOMSUDK37FI4PX4VTETF5EZCSQIVOJTHF";
const POOL_CONTRACT_ID = "CDT3YFP5U4E5UYACG24WZ4LKD3O3YUM73XPN2QJRPKSBIYQRQM7RSBJM";
const TOKEN_CONTRACT_ID = "CDBWJK7HIZGHGLH472ZEBK2Y4S5E2UVBUSTF6BRPZKEVCUI5OTKC7TZZ";

// Dummy account for read-only simulations (no secret key needed)
const DUMMY_SOURCE = "GAAZI4TCR3TY5OJHCTJC2A4QSYRZPBW64EGLYJFMGWYVJ3M2B36JGG4A";

const rpcServer = new rpc.Server(RPC_URL);
const PORT = 8080;

// ─── Contract Instances for State Reads ───────────────────────
const routerContract = new Contract(ROUTER_CONTRACT_ID);
const poolContract = new Contract(POOL_CONTRACT_ID);
const tokenContract = new Contract(TOKEN_CONTRACT_ID);

// ─── Helper: Simulate a Read-Only Contract Call ───────────────
async function simulateContractCall(contract, method, args = []) {
  const account = new Account(DUMMY_SOURCE, "0");
  const tx = new TransactionBuilder(account, {
    fee: "100",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  const simResult = await rpcServer.simulateTransaction(tx);
  if (rpc.Api.isSimulationSuccess(simResult) && simResult.result?.retval) {
    return scValToNative(simResult.result.retval);
  }
  return null;
}

// ─── Read Contract State & Broadcast ──────────────────────────
async function readContractState() {
  try {
    // Read pool reserves using Contract + TransactionBuilder + simulateTransaction
    const reserves = await simulateContractCall(poolContract, "get_reserves");

    // Read swap count from router contract
    const swapCount = await simulateContractCall(routerContract, "get_swap_count");

    // Read total volume from router contract
    const totalVolume = await simulateContractCall(routerContract, "get_total_volume");

    // Read fee from pool contract
    const feeBps = await simulateContractCall(poolContract, "get_fee_bps");

    // Read total shares from pool
    const totalShares = await simulateContractCall(poolContract, "get_total_shares");

    const statePayload = {
      type: "CONTRACT_STATE",
      reserves: reserves
        ? { reserveA: reserves[0]?.toString(), reserveB: reserves[1]?.toString() }
        : null,
      swapCount: swapCount?.toString() || "0",
      totalVolume: totalVolume?.toString() || "0",
      feeBps: feeBps || 30,
      totalShares: totalShares?.toString() || "0",
      timestamp: new Date().toISOString(),
    };

    console.log(`[State] Reserves: ${JSON.stringify(statePayload.reserves)} | Swaps: ${statePayload.swapCount}`);
    broadcast(statePayload);
  } catch (err) {
    console.warn("Contract state read warning:", err.message);
  }
}

// Start WebSocket Server for real-time frontend streaming
const wss = new WebSocketServer({ port: PORT });
console.log(`🚀 Event Poller WebSocket Server running on ws://localhost:${PORT}`);

const broadcast = (data) => {
  const payload = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === 1) { // OPEN
      client.send(payload);
    }
  });
};

wss.on("connection", (ws) => {
  console.log("⚡ Frontend client connected to Soroban Event Stream");
  ws.send(JSON.stringify({ type: "INIT", message: "Connected to Stellar DEX Event Poller" }));
  // Send initial contract state to newly connected client
  readContractState();
});

let lastLedger = 0;

async function pollEvents() {
  try {
    const latestLedger = await rpcServer.getLatestLedger();
    const startLedger = lastLedger > 0 ? lastLedger : Math.max(1, latestLedger.sequence - 100);

    const response = await rpcServer.getEvents({
      startLedger,
      filters: [
        {
          type: "contract",
          contractIds: [ROUTER_CONTRACT_ID, POOL_CONTRACT_ID, TOKEN_CONTRACT_ID],
        },
      ],
      limit: 50,
    });

    if (response.events && response.events.length > 0) {
      for (const ev of response.events) {
        console.log(`[Event ${ev.ledger}] Contract: ${ev.contractId} | Topic: ${ev.topic}`);
        broadcast({
          type: "CONTRACT_EVENT",
          contractId: ev.contractId,
          ledger: ev.ledger,
          topic: ev.topic,
          value: ev.value,
          timestamp: new Date().toISOString(),
        });
      }
    }

    lastLedger = latestLedger.sequence;
  } catch (err) {
    console.warn("Polling warning:", err.message);
  }
}

// Poll events every 4 seconds (matching Stellar ledger close time)
setInterval(pollEvents, 4000);
pollEvents();

// Read contract state every 12 seconds (every ~2 ledgers)
setInterval(readContractState, 12000);
readContractState();
