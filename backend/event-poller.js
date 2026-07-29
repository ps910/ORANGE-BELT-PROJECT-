const { rpc } = require("@stellar/stellar-sdk");
const { WebSocketServer } = require("ws");

const RPC_URL = "https://soroban-testnet.stellar.org";
const ROUTER_CONTRACT_ID = "CAYPVNO3BGPBMTYRH2BZ4INKOMSUDK37FI4PX4VTETF5EZCSQIVOJTHF";
const POOL_CONTRACT_ID = "CDT3YFP5U4E5UYACG24WZ4LKD3O3YUM73XPN2QJRPKSBIYQRQM7RSBJM";
const TOKEN_CONTRACT_ID = "CDBWJK7HIZGHGLH472ZEBK2Y4S5E2UVBUSTF6BRPZKEVCUI5OTKC7TZZ";

const rpcServer = new rpc.Server(RPC_URL);
const PORT = 8080;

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

// Poll every 4 seconds (matching Stellar ledger close time)
setInterval(pollEvents, 4000);
pollEvents();
