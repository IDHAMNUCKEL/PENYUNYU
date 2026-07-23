const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Masukkan URL Google Apps Script anda di sini jika ada
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbybxEzXLKR9l8QmkkhrpEVyXZy00VJtL5FsC-dRDAwyJLGeOICr8JgfBNRazkJsP9MI/exec";

// --- TETAPAN PERMAINAN ---
let score = 0;
let lives = 3;
let timeRemaining = 60;
let jaringCollected = 0;
let isGameOver = false;

// --- TETAPAN PEMAIN (PENYU) ---
const player = {
  x: 200,
  y: 650,
  width: 60,
  height: 60,
  normalSpeed: 5,
  currentSpeed: 5,
  isSlowed: false
};

// --- LALUAN FAIL ASSET (Sesuaai dengan folder assets/ anda) ---
const assetSources = {
  back: 'assets/back.png',
  penyu: 'assets/penyu.png',
  penyuSlow: 'assets/penyu2.png',
  botol: 'assets/botol.png',
  pastik: 'assets/pastik.png',
  sampah: 'assets/sampah.png',
  obor: 'assets/obor.png',
  sealion: 'assets/sealion.png'
};

const loadedImages = {};

// --- FUNGSI MEMUAT NAIK SEMUA GAMBAR ---
function loadAllAssets() {
  const promises = [];
  
  for (let key in assetSources) {
    promises.push(
      new Promise((resolve) => {
        const img = new Image();
        img.src = assetSources[key];
        img.onload = () => {
          loadedImages[key] = img;
          resolve();
        };
        img.onerror = () => {
          console.error(`Gagal memuat naik imej: ${assetSources[key]}`);
          resolve();
        };
      })
    );
  }

  return Promise.all(promises);
}

// --- KAWALAN PAPAN KEKUNCI ---
const keys = {};
window.addEventListener('keydown', (e) => { keys[e.key] = true; });
window.addEventListener('keyup', (e) => { keys[e.key] = false; });

// --- SENARAI ITEM JATUH ---
const itemTypes = [
  { key: 'botol', score: 10, lives: 0, speed: 3, rarity: 0.35 },
  { key: 'pastik', score: 30, lives: 0, speed: 2.5, rarity: 0.25 },
  { key: 'sampah', score: 50, lives: 0, speed: 4, rarity: 0.1 },
  { key: 'obor', score: -10, lives: 0, speed: 2, rarity: 0.15 },
  { key: 'sealion', score: -20, lives: 0, speed: 3, rarity: 0.15 }
];

let fallingItems = [];

// --- LOGIK PERGERAKAN PENYU ---
function updatePlayerPosition() {
  if (keys['ArrowUp'] || keys['w'] || keys['W']) player.y -= player.currentSpeed;
  if (keys['ArrowDown'] || keys['s'] || keys['S']) player.y += player.currentSpeed;
  if (keys['ArrowLeft'] || keys['a'] || keys['A']) player.x -= player.currentSpeed;
  if (keys['ArrowRight'] || keys['d'] || keys['D']) player.x += player.currentSpeed;

  player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));
  player.y = Math.max(0, Math.min(canvas.height - player.height, player.y));
}

// --- SEMAKAN PERLANGGARAN ---
function checkCollision(rect1, rect2) {
  return (
    rect1.x < rect2.x + rect2.width &&
    rect1.x + rect1.width > rect2.x &&
    rect1.y < rect2.y + rect2.height &&
    rect1.y + rect1.height > rect2.y
  );
}

// --- PENJANA ITEM JATUH ---
function spawnItem() {
  if (isGameOver) return;
  const rand = Math.random();
  let cumulative = 0;
  let selected = itemTypes[0];

  for (let item of itemTypes) {
    cumulative += item.rarity;
    if (rand <= cumulative) {
      selected = item;
      break;
    }
  }

  fallingItems.push({
    ...selected,
    x: Math.random() * (canvas.width - 45),
    y: -50,
    width: 45,
    height: 45
  });
}

// --- LOGIK PERMAINAN ---
function update() {
  if (isGameOver) return;

  updatePlayerPosition();

  for (let i = fallingItems.length - 1; i >= 0; i--) {
    let item = fallingItems[i];
    item.y += item.speed;

    if (checkCollision(player, item)) {
      score = Math.max(0, score + item.score);
      lives += item.lives;

      // Jika terlanggar plastik / jaring
      if (item.key === 'pastik') {
        jaringCollected++;
        if (!player.isSlowed) {
          player.isSlowed = true;
          player.currentSpeed = player.normalSpeed * 0.4;

          setTimeout(() => {
            player.currentSpeed = player.normalSpeed;
            player.isSlowed = false;
          }, 3000);
        }
      }

      fallingItems.splice(i, 1);

      if (lives <= 0) {
        endGame("Nyawa Anda Telah Habis!");
        return;
      }
      continue;
    }

    if (item.y > canvas.height) {
      fallingItems.splice(i, 1);
    }
  }

  document.getElementById('score').innerText = score;
  document.getElementById('lives').innerText = lives;
}

// --- LUKIS ELEMEN DALAM KANVAS ---
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 1. Lukis Latar Belakang (assets/back.png)
  if (loadedImages.back) {
    ctx.drawImage(loadedImages.back, 0, 0, canvas.width, canvas.height);
  }

  // 2. Lukis Penyu (Guna penyu2.png jika perlahan, penyu.png jika normal)
  const currentTurtleImg = player.isSlowed ? loadedImages.penyuSlow : loadedImages.penyu;
  if (currentTurtleImg) {
    ctx.drawImage(currentTurtleImg, player.x, player.y, player.width, player.height);
  }

  // 3. Lukis Item Jatuh
  fallingItems.forEach(item => {
    const itemImg = loadedImages[item.key];
    if (itemImg) {
      ctx.drawImage(itemImg, item.x, item.y, item.width, item.height);
    }
  });
}

// --- LOOP PERMAINAN ---
function gameLoop() {
  update();
  draw();
  if (!isGameOver) {
    requestAnimationFrame(gameLoop);
  }
}

function endGame(reason) {
  isGameOver = true;
  document.getElementById('final-reason').innerText = reason;
  document.getElementById('final-score').innerText = score;
  document.getElementById('game-over-screen').classList.remove('hidden');
}

// Mula Permainan Selepas Gambar Selesai Dimuat Naik
loadAllAssets().then(() => {
  setInterval(spawnItem, 1200);
  
  setInterval(() => {
    if (!isGameOver) {
      timeRemaining--;
      document.getElementById('timer').innerText = timeRemaining;
      if (timeRemaining <= 0) endGame("Masa Telah Tamat!");
    }
  }, 1000);

  // --- LOGIK HANTAR SKOR KE GOOGLE SHEETS ---
document.getElementById('leaderboard-form').addEventListener('submit', function (e) {
  e.preventDefault(); // Elak halaman daripada 'refresh'

  const submitBtn = document.getElementById('submit-btn');
  const playerName = document.getElementById('player-name').value;

  if (!playerName.trim()) {
    alert("Sila masukkan nama anda!");
    return;
  }

  // Tukar status butang semasa menghantar
  submitBtn.disabled = true;
  submitBtn.innerText = "Menghantar...";

  // Hantar data ke Google Apps Script
  fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    mode: 'no-cors', // Memastikan tiada seatan CORS daripada pelayar web
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: playerName,
      score: score
    })
  })
  .then(() => {
    alert("Skor anda berjaya dihantar ke Google Sheets!");
    submitBtn.innerText = "Telah Dihantar";
    document.getElementById('player-name').value = ''; // Kosongkan ruangan nama
  })
  .catch(error => {
    console.error("Ralat!", error);
    alert("Gagal menghantar skor. Sila cuba lagi.");
    submitBtn.disabled = false;
    submitBtn.innerText = "Hantar Skor";
  });
});

  gameLoop();
});