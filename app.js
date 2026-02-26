import { WebSocketServer } from "ws";

const PORT = 8080;
const wss = new WebSocketServer({ port: PORT, path: "/tasks", host: "0.0.0.0" });

let tasks = [];

function broadcast(message) {
  const raw = JSON.stringify(message);
  wss.clients.forEach((client) => {
    if (client.readyState === client.OPEN) {
      client.send(raw);
    }
  });
}

function sendTo(ws, message) {
  ws.send(JSON.stringify(message));
}

wss.on("connection", (ws) => {
  console.log("Cliente conectado");

  sendTo(ws, { type: "tasks", tasks });

  ws.on("message", (data) => {
    let message;

    try {
      message = JSON.parse(data.toString());
    } catch {
      sendTo(ws, { type: "error", message: "Mensaje inválido" });
      return;
    }

    const { action, task, index } = message;

    switch (action) {
      case "post": {
        if (!task || !task.titulo || !task.descripcion || !task.estatus) {
          sendTo(ws, { type: "error", message: `post_${Date.now()}` });
          return;
        }
            console.log({ titulo: task.titulo, descripcion: task.descripcion, estatus: task.estatus });
        tasks.push({ titulo: task.titulo, descripcion: task.descripcion, estatus: task.estatus });
        broadcast({ type: "tasks", tasks });
        break;
      }

      case "update": {
        const idx = Number(index);
        if (isNaN(idx) || idx < 0 || idx >= tasks.length) {
          sendTo(ws, { type: "error", message: `update_${Date.now()}` });
          return;
        }
        if (!task || !task.titulo || !task.descripcion || !task.estatus) {
          sendTo(ws, { type: "error", message: `update_${Date.now()}` });
          return;
        }
        tasks[idx] = { titulo: task.titulo, descripcion: task.descripcion, estatus: task.estatus };
        broadcast({ type: "tasks", tasks });
        break;
      }

      case "delete": {
        const idx = Number(index);
        if (isNaN(idx) || idx < 0 || idx >= tasks.length) {
          sendTo(ws, { type: "error", message: `delete_${Date.now()}` });
          return;
        }
        tasks.splice(idx, 1);
        broadcast({ type: "tasks", tasks });
        break;
      }

      default: {
        sendTo(ws, { type: "error", message: "Acción desconocida" });
        break;
      }
    }
  });

  ws.on("close", () => {
    console.log("Cliente desconectado");
  });

  ws.on("error", (err) => {
    console.error("Error en cliente:", err.message);
  });
});

console.log(`Servidor WebSocket escuchando en ws://localhost:${PORT}/tasks`);