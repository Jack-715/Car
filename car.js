const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const scoreDisplay = document.getElementById('scoreDisplay');
const speedDisplay = document.getElementById('speedDisplay');
const finalScore = document.getElementById('finalScore');

// Game constants
const ROAD_MARGIN = 40;
const LANE_WIDTH = (canvas.width - ROAD_MARGIN * 2) / 3;
const CAR_WIDTH = 40;
const CAR_HEIGHT = 70;

// Game state
let animationId;
let isPlaying = false;
let score = 0;
let gameSpeed = 5;
let roadOffset = 0;
let enemies = [];
let enemySpawnTimer = 0;

// Player Object
const player = {
  x: canvas.width / 2 - CAR_WIDTH / 2,
  y: canvas.height - CAR_HEIGHT - 30,
  width: CAR_WIDTH,
  height: CAR_HEIGHT,
  speed: 6,
  movingLeft: false,
  movingRight: false,
  color: '#e74c3c'
};

// Controls listeners
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') player.movingLeft = true;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') player.movingRight = true;
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') player.movingLeft = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') player.movingRight = false;
});

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

function startGame() {
  resetGame();
  startScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');
  isPlaying = true;
  gameLoop();
}

function resetGame() {
  score = 0;
  gameSpeed = 5;
  roadOffset = 0;
  enemies = [];
  enemySpawnTimer = 0;
  player.x = canvas.width / 2 - CAR_WIDTH / 2;
  player.movingLeft = false;
  player.movingRight = false;
  scoreDisplay.textContent = `Score: 0`;
  speedDisplay.textContent = `Speed: 50 km/h`;
}

function endGame() {
  isPlaying = false;
  cancelAnimationFrame(animationId);
  finalScore.textContent = `Final Score: ${Math.floor(score)}`;
  gameOverScreen.classList.remove('hidden');
}

// Vehicle Drawing Helper
function drawCar(x, y, width, height, color) {
  // Body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 8);
  ctx.fill();

  // Roof/Cabin
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.roundRect(x + 5, y + 15, width - 10, height - 30, 4);
  ctx.fill();

  // Windshield
  ctx.fillStyle = '#3498db';
  ctx.fillRect(x + 7, y + 18, width - 14, 10);
  ctx.fillRect(x + 7, y + height - 26, width - 14, 8);

  // Lights
  ctx.fillStyle = color === player.color ? '#f1c40f' : '#e74c3c';
  ctx.fillRect(x + 4, y + 2, 6, 4);
  ctx.fillRect(x + width - 10, y + 2, 6, 4);
}

function drawRoad() {
  // Grass / Shoulders
  ctx.fillStyle = '#27ae60';
  ctx.fillRect(0, 0, ROAD_MARGIN, canvas.height);
  ctx.fillRect(canvas.width - ROAD_MARGIN, 0, ROAD_MARGIN, canvas.height);

  // Asphalt
  ctx.fillStyle = '#34495e';
  ctx.fillRect(ROAD_MARGIN, 0, canvas.width - ROAD_MARGIN * 2, canvas.height);

  // Road Borders
  ctx.fillStyle = '#ecf0f1';
  ctx.fillRect(ROAD_MARGIN - 4, 0, 4, canvas.height);
  ctx.fillRect(canvas.width - ROAD_MARGIN, 0, 4, canvas.height);

  // Dashed Lane Dividers
  ctx.strokeStyle = '#f1c40f';
  ctx.lineWidth = 4;
  ctx.setLineDash([20, 20]);
  ctx.lineDashOffset = -roadOffset;

  for (let i = 1; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(ROAD_MARGIN + LANE_WIDTH * i, 0);
    ctx.lineTo(ROAD_MARGIN + LANE_WIDTH * i, canvas.height);
    ctx.stroke();
  }

  ctx.setLineDash([]); // Reset dash state
}

function spawnEnemy() {
  const laneIndex = Math.floor(Math.random() * 3);
  const laneCenterX = ROAD_MARGIN + laneIndex * LANE_WIDTH + (LANE_WIDTH / 2);
  const x = laneCenterX - CAR_WIDTH / 2;

  const colors = ['#3498db', '#9b59b6', '#e67e22', '#1abc9c'];
  const randomColor = colors[Math.floor(Math.random() * colors.length)];

  enemies.push({
    x: x,
    y: -CAR_HEIGHT,
    width: CAR_WIDTH,
    height: CAR_HEIGHT,
    speed: gameSpeed * (0.6 + Math.random() * 0.4),
    color: randomColor
  });
}

function checkCollision(rect1, rect2) {
  return (
    rect1.x < rect2.x + rect2.width &&
    rect1.x + rect1.width > rect2.x &&
    rect1.y < rect2.y + rect2.height &&
    rect1.y + rect1.height > rect2.y
  );
}

function update() {
  // Move Road
  roadOffset += gameSpeed;
  if (roadOffset >= 40) roadOffset = 0;

  // Move Player
  if (player.movingLeft && player.x > ROAD_MARGIN + 5) {
    player.x -= player.speed;
  }
  if (player.movingRight && player.x + player.width < canvas.width - ROAD_MARGIN - 5) {
    player.x += player.speed;
  }

  // Enemy Spawning
  enemySpawnTimer++;
  const spawnInterval = Math.max(40, 100 - Math.floor(gameSpeed * 3));
  if (enemySpawnTimer > spawnInterval) {
    spawnEnemy();
    enemySpawnTimer = 0;
  }

  // Update Enemies & Check Collisions
  for (let i = enemies.length - 1; i >= 0; i--) {
    let enemy = enemies[i];
    enemy.y += gameSpeed;

    if (checkCollision(player, enemy)) {
      endGame();
      return;
    }

    // Remove off-screen enemies
    if (enemy.y > canvas.height) {
      enemies.splice(i, 1);
    }
  }

  // Score and Speed Increment
  score += 0.1 * (gameSpeed / 5);
  gameSpeed += 0.001; // Gradual difficulty scaling

  scoreDisplay.textContent = `Score: ${Math.floor(score)}`;
  speedDisplay.textContent = `Speed: ${Math.floor(gameSpeed * 10)} km/h`;
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawRoad();

  // Draw Enemies
  enemies.forEach((enemy) => {
    drawCar(enemy.x, enemy.y, enemy.width, enemy.height, enemy.color);
  });

  // Draw Player
  drawCar(player.x, player.y, player.width, player.height, player.color);
}

function gameLoop() {
  if (!isPlaying) return;
  update();
  render();
  animationId = requestAnimationFrame(gameLoop);
}