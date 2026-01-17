// Game Constants
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

// Tetromino Shapes
const SHAPES = [
    [], // Empty for 0 index
    [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // I - Cyan
    [[2, 0, 0], [2, 2, 2], [0, 0, 0]], // J - Dark Blue
    [[0, 0, 3], [3, 3, 3], [0, 0, 0]], // L - White
    [[4, 4], [4, 4]], // O - Light Blue
    [[0, 5, 5], [5, 5, 0], [0, 0, 0]], // S - Bright Blue
    [[0, 6, 0], [6, 6, 6], [0, 0, 0]], // T - Pale Blue
    [[7, 7, 0], [0, 7, 7], [0, 0, 0]]  // Z - Sky Blue
];

const COLORS = [
    'transparent',
    '#00f0ff', // I - Cyan
    '#0056b3', // J - Dark Blue (Classic Blue)
    '#ffffff', // L - White
    '#e3f2fd', // O - Very Light Blue
    '#2196f3', // S - Material Blue
    '#bbdefb', // T - Pale Blue
    '#64b5f6'  // Z - Light Blue
];

const canvas = document.getElementById('tetris-canvas');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const holdCanvas = document.getElementById('hold-canvas');
const holdCtx = holdCanvas.getContext('2d');

// Scale next/hold canvases for better rendering
nextCtx.scale(20 / BLOCK_SIZE, 20 / BLOCK_SIZE);
holdCtx.scale(20 / BLOCK_SIZE, 20 / BLOCK_SIZE);

let grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
let score = 0;
let lines = 0;
let level = 1;
let isPaused = true;
let isGameOver = false;
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;

let player = {
    pos: { x: 0, y: 0 },
    matrix: null,
    score: 0,
    colorIndex: 0
};

let nextPiece = null;
let holdPiece = null;
let canHold = true;

// --- GAME LOGIC ---

function createPiece(type) {
    if (type === 'I') return [SHAPES[1], 1];
    if (type === 'J') return [SHAPES[2], 2];
    if (type === 'L') return [SHAPES[3], 3];
    if (type === 'O') return [SHAPES[4], 4];
    if (type === 'S') return [SHAPES[5], 5];
    if (type === 'T') return [SHAPES[6], 6];
    if (type === 'Z') return [SHAPES[7], 7];
}

function getRandomPiece() {
    const pieces = 'ILJOTSZ';
    const type = pieces[pieces.length * Math.random() | 0];
    return createPiece(type);
}

function playerReset() {
    if (!nextPiece) {
        nextPiece = getRandomPiece();
    }

    const piece = nextPiece;
    player.matrix = piece[0];
    player.colorIndex = piece[1];
    player.pos.y = 0;
    player.pos.x = (grid[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);

    nextPiece = getRandomPiece();
    canHold = true;

    if (collide(grid, player)) {
        isGameOver = true;
        document.getElementById('overlay-title').innerText = "GAME OVER";
        document.getElementById('overlay-message').innerText = `Score: ${score}`;
        document.getElementById('start-btn').innerText = "TRY AGAIN";
        document.getElementById('game-overlay').classList.remove('hidden');
    }

    drawNext();
}

function collide(arena, player) {
    const [m, o] = [player.matrix, player.pos];
    for (let y = 0; y < m.length; ++y) {
        for (let x = 0; x < m[y].length; ++x) {
            if (m[y][x] !== 0 &&
                (arena[y + o.y] && arena[y + o.y][x + o.x]) !== 0) {
                return true;
            }
        }
    }
    return false;
}

function drawMatrix(matrix, offset, context) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                context.fillStyle = COLORS[value];
                // Base block
                context.fillRect((x + offset.x) * BLOCK_SIZE, (y + offset.y) * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);

                // Bevel/Highlight effect for "Fhenix" sleekness
                context.fillStyle = 'rgba(255,255,255,0.3)';
                context.fillRect((x + offset.x) * BLOCK_SIZE, (y + offset.y) * BLOCK_SIZE, BLOCK_SIZE, 4);
                context.fillRect((x + offset.x) * BLOCK_SIZE, (y + offset.y) * BLOCK_SIZE, 4, BLOCK_SIZE);

                context.fillStyle = 'rgba(0,0,0,0.1)';
                context.fillRect((x + offset.x) * BLOCK_SIZE + BLOCK_SIZE - 4, (y + offset.y) * BLOCK_SIZE, 4, BLOCK_SIZE);
                context.fillRect((x + offset.x) * BLOCK_SIZE, (y + offset.y) * BLOCK_SIZE + BLOCK_SIZE - 4, BLOCK_SIZE, 4);

                context.strokeStyle = 'rgba(255, 255, 255, 0.4)';
                context.lineWidth = 1;
                context.strokeRect((x + offset.x) * BLOCK_SIZE, (y + offset.y) * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
            }
        });
    });
}

function drawNext() {
    nextCtx.fillStyle = '#0a192f00'; // Clear transparently
    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);

    if (nextPiece) {
        // Center the piece in the 80x80 canvas (which is effectively 4x4 blocks scaled)
        // BLOCK_SIZE is 30, but we scaled context by 20/30 = 0.66
        // So drawing at size 30 pixels actually draws 20 pixels. canvas is 80px wide -> 4 blocks.
        const offsetX = (4 - nextPiece[0][0].length) / 2;
        const offsetY = (4 - nextPiece[0].length) / 2;
        drawMatrix(nextPiece[0], { x: offsetX, y: offsetY }, nextCtx);
    }
}

function drawHold() {
    holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
    if (holdPiece) {
        const offsetX = (4 - holdPiece[0][0].length) / 2;
        const offsetY = (4 - holdPiece[0].length) / 2;
        drawMatrix(holdPiece[0], { x: offsetX, y: offsetY }, holdCtx);
    }
}

function merge(arena, player) {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                arena[y + player.pos.y][x + player.pos.x] = value;
            }
        });
    });
}

function rotate(matrix, dir) {
    for (let y = 0; y < matrix.length; ++y) {
        for (let x = 0; x < y; ++x) {
            [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
        }
    }
    if (dir > 0) {
        matrix.forEach(row => row.reverse());
    } else {
        matrix.reverse();
    }
}

function playerRotate(dir) {
    const pos = player.pos.x;
    let offset = 1;
    rotate(player.matrix, dir);
    while (collide(grid, player)) {
        player.pos.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > player.matrix[0].length) {
            rotate(player.matrix, -dir);
            player.pos.x = pos;
            return;
        }
    }
}

function playerDrop() {
    player.pos.y++;
    if (collide(grid, player)) {
        player.pos.y--;
        merge(grid, player);
        playerReset();
        arenaSweep();
        updateScore();
    }
    dropCounter = 0;
}

function playerMove(dir) {
    player.pos.x += dir;
    if (collide(grid, player)) {
        player.pos.x -= dir;
    }
}

function playerHold() {
    if (!canHold) return;

    if (holdPiece === null) {
        holdPiece = [player.matrix, player.colorIndex];
        playerReset(); // Spawns next piece
    } else {
        let temp = [player.matrix, player.colorIndex];
        player.matrix = holdPiece[0];
        player.colorIndex = holdPiece[1];
        player.pos.y = 0;
        player.pos.x = (grid[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);
        holdPiece = temp;

        // Holding consumes the hold ability for this turn
        // reset drop position but keep same piece if we swapped
    }
    canHold = false;
    drawHold();
}

function arenaSweep() {
    let rowCount = 0;
    outer: for (let y = grid.length - 1; y > 0; --y) {
        for (let x = 0; x < grid[y].length; ++x) {
            if (grid[y][x] === 0) {
                continue outer;
            }
        }
        const row = grid.splice(y, 1)[0].fill(0);
        grid.unshift(row);
        ++y;
        rowCount++;
    }
    if (rowCount > 0) {
        // Scoring: 100, 300, 500, 800
        const lineScores = [0, 100, 300, 500, 800];
        score += lineScores[rowCount] * level;
        lines += rowCount;
        level = Math.floor(lines / 10) + 1;
        dropInterval = Math.max(100, 1000 - (level - 1) * 100);
    }
}

function updateScore() {
    document.getElementById('score').textContent = score;
    document.getElementById('lines').textContent = lines;
    document.getElementById('level').textContent = level;
}

function update(time = 0) {
    if (isPaused || isGameOver) return;

    const deltaTime = time - lastTime;
    lastTime = time;

    dropCounter += deltaTime;
    if (dropCounter > dropInterval) {
        playerDrop();
    }

    draw();
    requestAnimationFrame(update);
}

function draw() {
    // Fill background with semi-transparent dark blue to leave trails? No, clear it.
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawMatrix(grid, { x: 0, y: 0 }, ctx);
    drawMatrix(player.matrix, player.pos, ctx);
}

// Controls
document.addEventListener('keydown', event => {
    if (isPaused || isGameOver) return; // Only allow controls if game is running

    if (event.keyCode === 37) { // Left
        playerMove(-1);
    } else if (event.keyCode === 39) { // Right
        playerMove(1);
    } else if (event.keyCode === 40) { // Down
        playerDrop();
    } else if (event.keyCode === 38) { // Up (Rotate)
        playerRotate(1);
    } else if (event.keyCode === 67) { // C (Hold)
        playerHold();
    } else if (event.keyCode === 32) { // Space (Hard Drop)
        while (!collide(grid, player)) {
            player.pos.y++;
        }
        player.pos.y--;
        merge(grid, player);
        playerReset();
        arenaSweep();
        updateScore();
        dropCounter = 0;
    }
});

// Start/Pause Logic
document.getElementById('start-btn').addEventListener('click', () => {
    isGameOver = false;
    isPaused = false;
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    score = 0;
    lines = 0;
    level = 1;
    updateScore();
    playerReset();

    document.getElementById('game-overlay').classList.add('hidden');
    // document.getElementById('background-music').play(); // If we had audio
    update();
});

// Pause on escape?
document.addEventListener('keydown', event => {
    if (event.keyCode === 27 && !isGameOver) { // Esc
        isPaused = !isPaused;
        const overlay = document.getElementById('game-overlay');
        const title = document.getElementById('overlay-title');
        const btn = document.getElementById('start-btn');

        if (isPaused) {
            overlay.classList.remove('hidden');
            title.innerText = "PAUSED";
            btn.innerText = "RESUME";

            // Re-bind resume click just in case
            btn.onclick = () => {
                isPaused = false;
                overlay.classList.add('hidden');
                lastTime = performance.now(); // Reset time to avoid jump
                update();
            };
        } else {
            overlay.classList.add('hidden');
            lastTime = performance.now();
            update();
        }
    }
});

