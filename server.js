import express from "express";
import { WebSocketServer } from "ws";
import zmq from "zeromq";

const app = express();
const port = 3000;

app.use(express.json());

// ───────── ZMQ: Receive from laptop subs.py ─────────
const zmqPull = new zmq.Pull();
await zmqPull.connect("tcp://127.0.0.1:5557"); // same as before

// ───────── ZMQ: Send commands to laptop ─────────
const zmqPush = new zmq.Push();
await zmqPush.connect("tcp://127.0.0.1:5558"); // laptop bridge listens here

// ───────── WebSocket Server ─────────
const wss = new WebSocketServer({ noServer: true });
let clients = new Set();

wss.on("connection", (ws) => {
  clients.add(ws);
  ws.on("close", () => clients.delete(ws));
  console.log("Client connected. Active:", clients.size);
});

const server = app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});

// upgrade HTTP → WS
server.on("upgrade", (req, socket, head) => {
  if (req.url === "/ws") {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  } else socket.destroy();
});

// ───────── Forward sensor data from ZMQ → WS clients ─────────
(async () => {
  for await (const [msg] of zmqPull) {
    const data = msg.toString();
    console.log("Sensor:", data);
    for (const ws of clients) {
      if (ws.readyState === ws.OPEN) ws.send(data);
    }
  }
})();

// ───────── HTTP endpoint for sending test commands ─────────
app.post("/command", async (req, res) => {
  const { test } = req.body;
  console.log("Sending command:", test);
  await zmqPush.send(test);
  res.json({ sent: test });
});

