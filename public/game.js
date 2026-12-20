'use strict';

const WORLD_WIDTH = 1800;
const WORLD_HEIGHT = 1200;
const GAME_WIDTH = 960;
const GAME_HEIGHT = 600;

const socket = io({ autoConnect: false });
const joinOverlay = document.getElementById('join-overlay');
const joinForm = document.getElementById('join-form');
const joinButton = document.getElementById('join-button');
const nameInput = document.getElementById('player-name');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const chatMessages = document.getElementById('chat-messages');
const connectionStatus = document.getElementById('connection-status');
const connectionDot = document.getElementById('connection-dot');
const onlineCount = document.getElementById('online-count');
const hudName = document.getElementById('hud-name');
const hpFill = document.getElementById('hp-fill');
const hpText = document.getElementById('hp-text');

let pendingName = 'An';
let hasJoined = false;
let worldScene = null;

function setConnection(text, connected) {
  connectionStatus.textContent = text;
  connectionDot.classList.toggle('connected', Boolean(connected));
}

function addChatLine(text, type = 'system', data = null) {
  const line = document.createElement('div');
  if (type === 'chat' && data) {
    line.className = 'chat-line';
    const time = document.createElement('span');
    time.className = 'chat-time';
    time.textContent = data.time || '';
    const name = document.createElement('span');
    name.className = 'chat-name';
    name.textContent = `${data.name}:`;
    const message = document.createElement('span');
    message.textContent = ` ${data.message}`;
    line.append(time, name, message);
  } else {
    line.className = 'chat-system';
    line.textContent = text;
  }
  chatMessages.appendChild(line);
  while (chatMessages.children.length > 35) chatMessages.removeChild(chatMessages.firstChild);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

socket.on('connect', () => {
  setConnection('Đã kết nối', true);
  socket.emit('player:join', pendingName);
});

socket.on('disconnect', () => {
  setConnection('Mất kết nối', false);
  chatInput.disabled = true;
  document.getElementById('chat-send').disabled = true;
  addChatLine('Mất kết nối với máy chủ. Hãy tải lại trang để thử lại.');
});

socket.on('connect_error', (error) => {
  setConnection('Không kết nối được', false);
  joinButton.disabled = false;
  joinButton.textContent = 'Thử kết nối lại';
  addChatLine(`Lỗi kết nối: ${error.message}`);
});

socket.on('player:joined', (data) => {
  hasJoined = true;
  joinOverlay.classList.add('hidden');
  joinButton.disabled = false;
  joinButton.textContent = 'Vào thế giới';
  hudName.textContent = data.player.name;
  chatInput.disabled = false;
  document.getElementById('chat-send').disabled = false;
  if (worldScene) worldScene.setLocalPlayerId(data.id);
  addChatLine(`Bạn đã vào làng với tên ${data.player.name}.`);
});

socket.on('world:state', (players) => {
  onlineCount.textContent = String(players.length);
  if (worldScene) worldScene.applyWorldState(players);
  const me = players.find((player) => player.id === socket.id);
  if (me) {
    const percent = Math.max(0, Math.min(100, (me.hp / me.maxHp) * 100));
    hpFill.style.width = `${percent}%`;
    hpText.textContent = `${me.hp}/${me.maxHp}`;
    hudName.textContent = me.name;
  }
});

socket.on('system:message', (message) => addChatLine(message));
socket.on('chat:message', (data) => addChatLine('', 'chat', data));

joinForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (socket.connected) return;
  pendingName = nameInput.value.trim().slice(0, 16) || 'NhàLữHành';
  joinButton.disabled = true;
  joinButton.textContent = 'Đang kết nối...';
  setConnection('Đang kết nối...', false);
  socket.connect();
});

chatForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const message = chatInput.value.trim();
  if (!message || !socket.connected || !hasJoined) return;
  socket.emit('chat:send', message);
  chatInput.value = '';
  chatInput.focus();
});

class WorldScene extends Phaser.Scene {
  constructor() {
    super('WorldScene');
    this.players = new Map();
    this.localPlayerId = null;
    this.lastInputSentAt = 0;
    this.currentInput = { x: 0, y: 0 };
    this.followedPlayerId = null;
  }

  create() {
    worldScene = this;
    this.drawWorld();
    this.createHeroTexture();

    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setZoom(1.05);
    this.cameras.main.roundPixels = true;

    this.keys = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      arrowUp: Phaser.Input.Keyboard.KeyCodes.UP,
      arrowLeft: Phaser.Input.Keyboard.KeyCodes.LEFT,
      arrowDown: Phaser.Input.Keyboard.KeyCodes.DOWN,
      arrowRight: Phaser.Input.Keyboard.KeyCodes.RIGHT
    });
    this.input.keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT
    ]);

    this.cameras.main.fadeIn(250, 0, 0, 0);
  }

  drawWorld() {
    const ground = this.add.graphics();
    const tileSize = 32;
    for (let y = 0; y < WORLD_HEIGHT; y += tileSize) {
      for (let x = 0; x < WORLD_WIDTH; x += tileSize) {
        const hash = (x / tileSize * 17 + y / tileSize * 31) % 9;
        const colors = [0x477b45, 0x4b8048, 0x4a7d43, 0x527f49, 0x467641];
        ground.fillStyle(colors[hash % colors.length], 1);
        ground.fillRect(x, y, tileSize, tileSize);
        if (hash === 2 || hash === 6) {
          ground.fillStyle(0x5d8b4d, 0.75);
          ground.fillRect(x + 8, y + 8, 3, 3);
          ground.fillRect(x + 19, y + 21, 2, 2);
        }
      }
    }
    ground.setDepth(0);

    // Con đường đất chạy xuyên qua bản đồ.
    const road = this.add.graphics();
    road.fillStyle(0x8b7047, 1);
    road.fillRect(0, 505, WORLD_WIDTH, 92);
    road.fillRect(825, 0, 100, WORLD_HEIGHT);
    road.fillStyle(0x9c8050, 0.85);
    road.fillRect(0, 514, WORLD_WIDTH, 5);
    road.fillRect(0, 583, WORLD_WIDTH, 5);
    road.fillRect(834, 0, 5, WORLD_HEIGHT);
    road.fillRect(911, 0, 5, WORLD_HEIGHT);
    road.setDepth(1);

    // Hồ nước nhỏ phía tây bắc.
    const pond = this.add.graphics();
    pond.fillStyle(0x283f34, 1);
    pond.fillRect(180, 170, 230, 130);
    pond.fillStyle(0x397e9a, 1);
    pond.fillRect(188, 178, 214, 114);
    pond.fillStyle(0x6bb6bd, 0.55);
    pond.fillRect(215, 194, 72, 5);
    pond.fillRect(310, 250, 48, 4);
    pond.setDepth(2);

    // Cây pixel đơn giản, cố ý tránh khu vực đường chính ở giữa.
    const treePositions = [
      [90, 100], [150, 390], [470, 120], [580, 260], [690, 120], [1050, 145],
      [1190, 260], [1450, 130], [1640, 300], [1700, 720], [1480, 900], [1280, 1080],
      [1080, 850], [650, 950], [460, 760], [210, 940], [90, 760], [1580, 1080],
      [720, 350], [1120, 390], [1350, 650], [330, 1080], [1720, 1050], [1040, 1030]
    ];
    for (const [x, y] of treePositions) this.drawTree(x, y);

    // Điểm mốc của làng.
    this.add.text(900, 455, 'LÀNG KHỞI NGUYÊN', {
      fontFamily: 'Georgia, serif', fontSize: '20px', color: '#fff0bd',
      stroke: '#263d2b', strokeThickness: 5
    }).setOrigin(0.5).setDepth(3);

    this.drawPortal(1110, 545);
    this.add.text(1110, 585, 'CỔNG DỊCH CHUYỂN', {
      fontFamily: 'monospace', fontSize: '10px', color: '#ffe6a6',
      stroke: '#263d2b', strokeThickness: 3
    }).setOrigin(0.5).setDepth(3);

    // Hàng rào trang trí ở góc làng.
    const fence = this.add.graphics();
    fence.fillStyle(0x704c32, 1);
    for (let x = 570; x < 760; x += 28) {
      fence.fillRect(x, 420, 5, 36);
      fence.fillRect(x, 420, 5, 36);
    }
    fence.fillRect(570, 428, 190, 5);
    fence.fillRect(570, 445, 190, 5);
    fence.setDepth(4);
  }

  drawTree(x, y) {
    const tree = this.add.graphics();
    tree.fillStyle(0x35281d, 1);
    tree.fillRect(x - 5, y - 1, 11, 28);
    tree.fillStyle(0x244a30, 1);
    tree.fillRect(x - 20, y - 29, 40, 25);
    tree.fillRect(x - 14, y - 39, 28, 15);
    tree.fillStyle(0x347047, 1);
    tree.fillRect(x - 15, y - 27, 29, 13);
    tree.fillRect(x - 8, y - 36, 18, 9);
    tree.fillStyle(0x5b9850, 1);
    tree.fillRect(x - 9, y - 30, 6, 4);
    tree.setDepth(y);
  }

  drawPortal(x, y) {
    const portal = this.add.graphics();
    portal.fillStyle(0x302746, 1);
    portal.fillRect(x - 23, y - 28, 46, 55);
    portal.fillStyle(0xe5b75d, 1);
    portal.fillRect(x - 18, y - 24, 36, 48);
    portal.fillStyle(0x553d7d, 1);
    portal.fillRect(x - 13, y - 19, 26, 39);
    portal.fillStyle(0x9d83ee, 0.9);
    portal.fillRect(x - 8, y - 16, 16, 32);
    portal.setDepth(y - 1);
  }

  createHeroTexture() {
    if (this.textures.exists('hero-pixel')) return;
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    // Bóng và chân.
    g.fillStyle(0x253126, 0.45); g.fillRect(2, 21, 12, 3);
    g.fillStyle(0x273044, 1); g.fillRect(4, 16, 4, 6); g.fillRect(9, 16, 4, 6);
    g.fillStyle(0xead0a2, 1); g.fillRect(3, 1, 10, 7);
    g.fillStyle(0x3d2a24, 1); g.fillRect(2, 0, 12, 4); g.fillRect(2, 3, 3, 4);
    g.fillStyle(0x24364d, 1); g.fillRect(3, 8, 10, 9);
    g.fillStyle(0x4b83a3, 1); g.fillRect(4, 9, 8, 6);
    g.fillStyle(0xd9b46d, 1); g.fillRect(7, 9, 2, 7);
    g.fillStyle(0xead0a2, 1); g.fillRect(1, 9, 3, 7); g.fillRect(12, 9, 3, 7);
    g.fillStyle(0x202a37, 1); g.fillRect(5, 4, 2, 1); g.fillRect(10, 4, 2, 1);
    g.generateTexture('hero-pixel', 16, 24);
    g.destroy();
  }

  setLocalPlayerId(id) {
    this.localPlayerId = id;
    const own = this.players.get(id);
    if (own) {
      this.cameras.main.startFollow(own.sprite, true, 0.12, 0.12);
      this.followedPlayerId = id;
    }
  }

  createPlayer(player) {
    const sprite = this.add.image(player.x, player.y, 'hero-pixel')
      .setOrigin(0.5, 0.9)
      .setScale(2)
      .setTint(player.color || 0xffffff)
      .setDepth(player.y + 5);

    const name = this.add.text(player.x, player.y - 48, player.name, {
      fontFamily: 'monospace', fontSize: '11px', color: '#ffffff',
      stroke: '#1e2b22', strokeThickness: 4
    }).setOrigin(0.5, 1).setDepth(player.y + 8);

    const hpBack = this.add.rectangle(player.x, player.y - 40, 34, 4, 0x402b2e)
      .setOrigin(0.5, 0.5).setDepth(player.y + 7);
    const hpBar = this.add.rectangle(player.x - 17, player.y - 40, 34, 2.5, 0x70d58a)
      .setOrigin(0, 0.5).setDepth(player.y + 8);

    return { sprite, name, hpBack, hpBar, targetX: player.x, targetY: player.y };
  }

  applyWorldState(players) {
    const seen = new Set();
    for (const player of players) {
      seen.add(player.id);
      let view = this.players.get(player.id);
      if (!view) {
        view = this.createPlayer(player);
        this.players.set(player.id, view);
      }
      view.targetX = player.x;
      view.targetY = player.y;
      view.name.setText(player.name);
      view.hpBar.width = Math.max(0, 34 * (player.hp / player.maxHp));
      view.sprite.setTint(player.color || 0xffffff);
      if (player.id === this.localPlayerId) {
        view.sprite.setAlpha(1);
        if (this.followedPlayerId !== player.id) {
          this.cameras.main.startFollow(view.sprite, true, 0.12, 0.12);
          this.followedPlayerId = player.id;
        }
      }
    }

    for (const [id, view] of this.players.entries()) {
      if (!seen.has(id)) {
        view.sprite.destroy();
        view.name.destroy();
        view.hpBack.destroy();
        view.hpBar.destroy();
        this.players.delete(id);
      }
    }
  }

  update(time) {
    const up = this.keys.up.isDown || this.keys.arrowUp.isDown;
    const down = this.keys.down.isDown || this.keys.arrowDown.isDown;
    const left = this.keys.left.isDown || this.keys.arrowLeft.isDown;
    const right = this.keys.right.isDown || this.keys.arrowRight.isDown;
    const x = (right ? 1 : 0) - (left ? 1 : 0);
    const y = (down ? 1 : 0) - (up ? 1 : 0);
    this.currentInput = { x, y };

    if (socket.connected && time - this.lastInputSentAt >= 50) {
      socket.emit('player:input', this.currentInput);
      this.lastInputSentAt = time;
    }

    // Làm mượt vị trí nhận từ máy chủ để nhân vật không giật.
    for (const [id, view] of this.players.entries()) {
      const smoothing = id === this.localPlayerId ? 0.42 : 0.28;
      view.sprite.x = Phaser.Math.Linear(view.sprite.x, view.targetX, smoothing);
      view.sprite.y = Phaser.Math.Linear(view.sprite.y, view.targetY, smoothing);
      const px = view.sprite.x;
      const py = view.sprite.y;
      view.name.setPosition(px, py - 48);
      view.hpBack.setPosition(px, py - 40);
      view.hpBar.setPosition(px - 17, py - 40);
      const depth = Math.floor(py);
      view.sprite.setDepth(depth + 5);
      view.hpBack.setDepth(depth + 7);
      view.hpBar.setDepth(depth + 8);
      view.name.setDepth(depth + 9);
    }
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#477b45',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT
  },
  scene: [WorldScene]
});
