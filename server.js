'use strict';

const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = Number(process.env.PORT) || 3000;
const WORLD = { width: 1800, height: 1200 };
const TICK_MS = 50; // 20 lần cập nhật/giây
const PLAYER_SPEED = 190; // pixel/giây
const players = new Map();

app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => {
  res.json({ ok: true, players: players.size, world: WORLD });
});

function cleanName(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[<>\u0000-\u001F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
}

function publicPlayer(player) {
  return {
    id: player.id,
    name: player.name,
    x: Math.round(player.x * 100) / 100,
    y: Math.round(player.y * 100) / 100,
    hp: player.hp,
    maxHp: player.maxHp,
    color: player.color
  };
}

function broadcastWorld() {
  io.emit('world:state', Array.from(players.values(), publicPlayer));
}

io.on('connection', (socket) => {
  console.log(`[+] Kết nối: ${socket.id}`);

  socket.on('player:join', (rawName) => {
    // Không tạo hai nhân vật cho cùng một kết nối.
    if (players.has(socket.id)) return;

    const name = cleanName(rawName) || `NhàLữHành${players.size + 1}`;
    const palette = [0x63c7ff, 0xffc857, 0xb58cff, 0x75df9a, 0xff8e8e];
    const spawnX = 800 + Math.round((Math.random() - 0.5) * 180);
    const spawnY = 540 + Math.round((Math.random() - 0.5) * 120);

    const player = {
      id: socket.id,
      name,
      x: spawnX,
      y: spawnY,
      hp: 100,
      maxHp: 100,
      color: palette[players.size % palette.length],
      input: { x: 0, y: 0 },
      lastChatAt: 0
    };

    players.set(socket.id, player);
    socket.emit('player:joined', { id: socket.id, world: WORLD, player: publicPlayer(player) });
    io.emit('system:message', `${name} đã bước vào Làng Khởi Nguyên.`);
    broadcastWorld();
  });

  socket.on('player:input', (input) => {
    const player = players.get(socket.id);
    if (!player || !input || typeof input !== 'object') return;

    // Chỉ nhận hướng di chuyển -1, 0 hoặc 1; máy chủ tự tính vị trí.
    const x = Number(input.x);
    const y = Number(input.y);
    player.input.x = Number.isFinite(x) ? Math.max(-1, Math.min(1, x)) : 0;
    player.input.y = Number.isFinite(y) ? Math.max(-1, Math.min(1, y)) : 0;
  });

  socket.on('chat:send', (rawMessage) => {
    const player = players.get(socket.id);
    if (!player || typeof rawMessage !== 'string') return;

    const now = Date.now();
    if (now - player.lastChatAt < 700) return;

    const message = rawMessage
      .replace(/[<>\u0000-\u001F]/g, '')
      .trim()
      .slice(0, 140);

    if (!message) return;
    player.lastChatAt = now;
    io.emit('chat:message', {
      name: player.name,
      message,
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    });
  });

  socket.on('disconnect', () => {
    const player = players.get(socket.id);
    if (player) {
      players.delete(socket.id);
      io.emit('system:message', `${player.name} đã rời khỏi thế giới.`);
      broadcastWorld();
    }
    console.log(`[-] Ngắt kết nối: ${socket.id}`);
  });
});

// Máy chủ là nơi quyết định tọa độ thật, tránh để trình duyệt tự gửi vị trí tùy ý.
let previousTick = Date.now();
setInterval(() => {
  const now = Date.now();
  const deltaSeconds = Math.min((now - previousTick) / 1000, 0.1);
  previousTick = now;

  for (const player of players.values()) {
    let dx = player.input.x;
    let dy = player.input.y;
    const length = Math.hypot(dx, dy);

    if (length > 0) {
      dx /= length;
      dy /= length;
      player.x += dx * PLAYER_SPEED * deltaSeconds;
      player.y += dy * PLAYER_SPEED * deltaSeconds;
    }

    // Giữ nhân vật trong phạm vi bản đồ.
    player.x = Math.max(24, Math.min(WORLD.width - 24, player.x));
    player.y = Math.max(36, Math.min(WORLD.height - 24, player.y));
  }

  if (players.size > 0) broadcastWorld();
}, TICK_MS);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🎮 Game đang chạy tại: http://localhost:${PORT}`);
  console.log('Mở thêm tab hoặc trình duyệt khác để thử nhiều người chơi.\n');
});
