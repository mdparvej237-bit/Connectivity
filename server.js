const path = require("path");
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));

io.on("connection", (socket) => {
  socket.on("join-room", (roomId) => {
    const cleanRoom = String(roomId || "").trim();
    if (!cleanRoom) return;

    const room = io.sockets.adapter.rooms.get(cleanRoom);
    const clientCount = room ? room.size : 0;

    if (clientCount >= 2) {
      socket.emit("room-full", cleanRoom);
      return;
    }

    socket.join(cleanRoom);
    socket.data.roomId = cleanRoom;
    socket.emit("joined-room", cleanRoom);

    if (clientCount === 1) {
      socket.to(cleanRoom).emit("peer-joined", socket.id);
    }
  });

  socket.on("offer", ({ roomId, offer }) => {
    socket.to(roomId).emit("offer", { offer, from: socket.id });
  });

  socket.on("answer", ({ roomId, answer }) => {
    socket.to(roomId).emit("answer", { answer, from: socket.id });
  });

  socket.on("ice-candidate", ({ roomId, candidate }) => {
    socket.to(roomId).emit("ice-candidate", { candidate, from: socket.id });
  });

  socket.on("end-call", (roomId) => {
    if (roomId) {
      socket.to(roomId).emit("call-ended");
    }
  });

  socket.on("disconnect", () => {
    const roomId = socket.data.roomId;
    if (roomId) {
      socket.to(roomId).emit("peer-left");
    }
  });
});

server.listen(PORT, () => {
  console.log(`Connectivity server running at http://localhost:${PORT}`);
});
