/**
 * 8-Puzzle Pro - Core Logic
 * Includes: Game State, A* Solver, UI Sync, Image Slicing
 */

// --- Constants & State ---
const GRID_SIZE = 3;
let board = [1, 2, 3, 4, 5, 6, 7, 8, 0]; // 0 is the empty tile
let moves = 0;
let seconds = 0;
let timerInterval = null;
let isSolved = false;
let currentImageUrl = 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80'; // Default Yosemite
let bestScore = localStorage.getItem('8puzzle-best-score') || Infinity;

// UI Elements
const boardEl = document.getElementById('game-board');
const moveCountEl = document.getElementById('move-count');
const timerEl = document.getElementById('timer');
const winOverlay = document.getElementById('win-overlay');
const bestScoreEl = document.getElementById('best-score');
const toggleNumbers = document.getElementById('toggle-numbers');

// --- Initialization ---
function init() {
    updateBestScoreUI();
    renderBoard();
    updateTheme();
}

function updateBestScoreUI() {
    bestScoreEl.textContent = bestScore === Infinity ? '--' : bestScore;
}

function renderBoard() {
    boardEl.innerHTML = '';
    board.forEach((val, idx) => {
        const tile = document.createElement('div');
        tile.className = `tile ${val === 0 ? 'tile-empty' : ''}`;
        tile.dataset.index = idx;
        
        if (val !== 0) {
            // Calculate slice position (1-based tile value: 1 to 8)
            // Goal positions: 
            // 1(0,0), 2(0,1), 3(0,2)
            // 4(1,0), 5(1,1), 6(1,2)
            // 7(2,0), 8(2,1), 0(2,2)
            const goalIdx = val - 1;
            const row = Math.floor(goalIdx / GRID_SIZE);
            const col = goalIdx % GRID_SIZE;
            
            tile.style.backgroundImage = `url(${currentImageUrl})`;
            tile.style.backgroundPosition = `${(col * 100) / (GRID_SIZE - 1)}% ${(row * 100) / (GRID_SIZE - 1)}%`;
            
            const numSpan = document.createElement('span');
            numSpan.className = 'tile-number';
            numSpan.textContent = val;
            tile.appendChild(numSpan);
        }
        
        tile.addEventListener('click', () => handleTileClick(idx));
        boardEl.appendChild(tile);
    });
    
    // Sync number visibility
    if (!toggleNumbers.checked) {
        boardEl.classList.add('hide-numbers');
    } else {
        boardEl.classList.remove('hide-numbers');
    }
}

// --- Game Logic ---
function handleTileClick(idx) {
    if (isSolved) return;
    const emptyIdx = board.indexOf(0);
    if (isAdjacent(idx, emptyIdx)) {
        moveTile(idx, emptyIdx);
    }
}

function isAdjacent(idx1, idx2) {
    const r1 = Math.floor(idx1 / GRID_SIZE);
    const c1 = idx1 % GRID_SIZE;
    const r2 = Math.floor(idx2 / GRID_SIZE);
    const c2 = idx2 % GRID_SIZE;
    return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
}

function moveTile(fromIdx, toIdx) {
    if (!timerInterval) startTimer();
    
    // Swap
    [board[fromIdx], board[toIdx]] = [board[toIdx], board[fromIdx]];
    moves++;
    moveCountEl.textContent = moves;
    
    renderBoard();
    checkWin();
}

function checkWin() {
    const winState = [1, 2, 3, 4, 5, 6, 7, 8, 0];
    if (board.every((v, i) => v === winState[i])) {
        endGame(true);
    }
}

function endGame(won) {
    isSolved = won;
    clearInterval(timerInterval);
    timerInterval = null;
    
    if (won) {
        if (moves < bestScore) {
            bestScore = moves;
            localStorage.setItem('8puzzle-best-score', bestScore);
            updateBestScoreUI();
        }
        winOverlay.classList.remove('pointer-events-none');
        winOverlay.style.opacity = '1';
        document.getElementById('win-msg').textContent = `Finished in ${moves} moves and ${formatTime(seconds)}!`;
    }
}

// --- Timer ---
function startTimer() {
    seconds = 0;
    timerInterval = setInterval(() => {
        seconds++;
        timerEl.textContent = formatTime(seconds);
    }, 1000);
}

function formatTime(s) {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// --- Shuffle ---
function shuffleGame() {
    isSolved = false;
    moves = 0;
    seconds = 0;
    moveCountEl.textContent = '0';
    timerEl.textContent = '00:00';
    clearInterval(timerInterval);
    timerInterval = null;
    winOverlay.classList.add('pointer-events-none');
    winOverlay.style.opacity = '0';
    
    // Perform 100-200 valid random moves to ensure solvability
    board = [1, 2, 3, 4, 5, 6, 7, 8, 0];
    let shuffleMoves = 200;
    while (shuffleMoves > 0) {
        const emptyIdx = board.indexOf(0);
        const neighbors = getNeighbors(emptyIdx);
        const randMove = neighbors[Math.floor(Math.random() * neighbors.length)];
        [board[emptyIdx], board[randMove]] = [board[randMove], board[emptyIdx]];
        shuffleMoves--;
    }
    renderBoard();
}

function getNeighbors(idx) {
    const neighbors = [];
    const r = Math.floor(idx / GRID_SIZE);
    const c = idx % GRID_SIZE;
    
    if (r > 0) neighbors.push(idx - GRID_SIZE); // Up
    if (r < GRID_SIZE - 1) neighbors.push(idx + GRID_SIZE); // Down
    if (c > 0) neighbors.push(idx - 1); // Left
    if (c < GRID_SIZE - 1) neighbors.push(idx + 1); // Right
    
    return neighbors;
}

// --- Image Slicing / Theme ---
async function fetchNewImage(keyword) {
    const searchBtn = document.getElementById('search-btn');
    const originalText = searchBtn.textContent;
    searchBtn.disabled = true;
    searchBtn.textContent = 'Searching...';
    
    try {
        // use images.unsplash.com with random seed for better reliability
        const randomId = Math.floor(Math.random() * 1000000);
        const url = `https://images.unsplash.com/photo-1?auto=format&fit=crop&w=800&q=80&sig=${randomId}&query=${encodeURIComponent(keyword)}`;
        
        // Test if the image loads
        const img = new Image();
        img.src = url;
        await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
        });

        currentImageUrl = url;
        shuffleGame();
    } catch (e) {
        console.error(e);
        // Fallback to a nice gradient or specific keyword if search fails
        alert('Could not find that specific image. Try a broader term like "nature" or "galaxy".');
    } finally {
        searchBtn.disabled = false;
        searchBtn.textContent = originalText;
    }
}

function updateTheme() {
    renderBoard();
}

// --- Optimized A* Solver ---
class PuzzleNode {
    constructor(state, parent = null, moveIdx = -1, g = 0) {
        this.state = state;
        this.stateStr = state.join(',');
        this.parent = parent;
        this.moveIdx = moveIdx; 
        this.g = g;
        this.h = this.calculateHeuristic(state);
        this.f = this.g + this.h;
    }

    calculateHeuristic(state) {
        let distance = 0;
        for (let i = 0; i < state.length; i++) {
            const val = state[i];
            if (val !== 0) {
                const targetIdx = val - 1;
                const r1 = Math.floor(i / GRID_SIZE);
                const c1 = i % GRID_SIZE;
                const r2 = Math.floor(targetIdx / GRID_SIZE);
                const c2 = targetIdx % GRID_SIZE;
                distance += Math.abs(r1 - r2) + Math.abs(c1 - c2);
            }
        }
        return distance;
    }
}

function solveAStar(initialState) {
    const goalState = "1,2,3,4,5,6,7,8,0";
    const startNode = new PuzzleNode(initialState);
    
    // Open set as a simple array (sorting is optimized to only happens once per loop)
    const openSet = [startNode];
    // Closed set using a Map for O(1) lookups and to store the best 'g' score
    const closedSet = new Map();
    
    let iterations = 0;
    const MAX_ITERATIONS = 10000;

    while (openSet.length > 0 && iterations < MAX_ITERATIONS) {
        iterations++;
        
        // Get node with lowest f
        openSet.sort((a, b) => a.f - b.f);
        const current = openSet.shift();
        
        if (current.stateStr === goalState) {
            return reconstructPath(current);
        }
        
        closedSet.set(current.stateStr, current.g);
        
        const emptyIdx = current.state.indexOf(0);
        const neighbors = getNeighbors(emptyIdx);
        
        for (const neighborIdx of neighbors) {
            const nextState = [...current.state];
            [nextState[emptyIdx], nextState[neighborIdx]] = [nextState[neighborIdx], nextState[emptyIdx]];
            const nextStateStr = nextState.join(',');
            
            const nextG = current.g + 1;
            
            if (closedSet.has(nextStateStr) && nextG >= closedSet.get(nextStateStr)) {
                continue;
            }
            
            const newNode = new PuzzleNode(nextState, current, neighborIdx, nextG);
            
            // Check if it's already in openSet with a better score
            const existingOpen = openSet.find(n => n.stateStr === nextStateStr);
            if (!existingOpen) {
                openSet.push(newNode);
            } else if (nextG < existingOpen.g) {
                existingOpen.g = nextG;
                existingOpen.f = nextG + existingOpen.h;
                existingOpen.parent = current;
            }
        }
    }
    return null;
}

function reconstructPath(node) {
    const path = [];
    while (node.parent) {
        path.push(node.moveIdx);
        node = node.parent;
    }
    return path.reverse();
}

// --- UI Actions & Feedback ---
async function provideHint() {
    const hintBtn = document.getElementById('hint-btn');
    const originalText = hintBtn.textContent;
    hintBtn.disabled = true;
    hintBtn.textContent = 'Thinking...';
    
    // Use requestAnimationFrame to let UI update before heavy calc
    await new Promise(r => setTimeout(r, 50));
    
    const path = solveAStar([...board]);
    
    if (path && path.length > 0) {
        const nextMoveIdx = path[0];
        const tiles = document.querySelectorAll('.tile');
        const hintTile = tiles[nextMoveIdx];
        hintTile.classList.add('hint-highlight');
        setTimeout(() => hintTile.classList.remove('hint-highlight'), 1500);
    }
    
    hintBtn.disabled = false;
    hintBtn.textContent = originalText;
}

async function autoSolve() {
    const solveBtn = document.getElementById('solve-btn');
    const originalText = solveBtn.textContent;
    solveBtn.disabled = true;
    solveBtn.textContent = 'Solving...';
    
    await new Promise(r => setTimeout(r, 50));
    const path = solveAStar([...board]);
    
    if (!path) {
        solveBtn.disabled = false;
        solveBtn.textContent = originalText;
        return;
    }
    
    for (const moveIdx of path) {
        if (isSolved) break;
        const emptyIdx = board.indexOf(0);
        moveTile(moveIdx, emptyIdx);
        await new Promise(r => setTimeout(r, 250));
    }
    
    solveBtn.disabled = false;
    solveBtn.textContent = originalText;
}

// --- Event Listeners ---
document.getElementById('shuffle-btn').addEventListener('click', shuffleGame);
document.getElementById('hint-btn').addEventListener('click', provideHint);
document.getElementById('solve-btn').addEventListener('click', autoSolve);
document.getElementById('search-btn').addEventListener('click', () => {
    const val = document.getElementById('search-input').value;
    if (val) fetchNewImage(val);
});

toggleNumbers.addEventListener('change', () => {
    boardEl.classList.toggle('hide-numbers', !toggleNumbers.checked);
});

// Arrow Key Controls
document.addEventListener('keydown', (e) => {
    if (isSolved) return;
    const emptyIdx = board.indexOf(0);
    const r = Math.floor(emptyIdx / GRID_SIZE);
    const c = emptyIdx % GRID_SIZE;
    
    let moveIdx = -1;
    if (e.key === 'ArrowUp' && r < GRID_SIZE - 1) moveIdx = emptyIdx + GRID_SIZE;
    if (e.key === 'ArrowDown' && r > 0) moveIdx = emptyIdx - GRID_SIZE;
    if (e.key === 'ArrowLeft' && c < GRID_SIZE - 1) moveIdx = emptyIdx + 1;
    if (e.key === 'ArrowRight' && c > 0) moveIdx = emptyIdx - 1;
    
    if (moveIdx !== -1) {
        moveTile(moveIdx, emptyIdx);
    }
});

// Mobile D-Pad
document.querySelectorAll('.d-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        if (isSolved) return;
        const dir = btn.dataset.dir;
        const emptyIdx = board.indexOf(0);
        const r = Math.floor(emptyIdx / GRID_SIZE);
        const c = emptyIdx % GRID_SIZE;
        
        let moveIdx = -1;
        // Logic inversed for D-Pad (Up button moves the tile BELOW 0 up into 0)
        if (dir === 'up' && r < GRID_SIZE - 1) moveIdx = emptyIdx + GRID_SIZE;
        if (dir === 'down' && r > 0) moveIdx = emptyIdx - GRID_SIZE;
        if (dir === 'left' && c < GRID_SIZE - 1) moveIdx = emptyIdx + 1;
        if (dir === 'right' && c > 0) moveIdx = emptyIdx - 1;
        
        if (moveIdx !== -1) moveTile(moveIdx, emptyIdx);
    });
});

// Init game
init();
