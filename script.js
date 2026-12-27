// Tic-Tac-Toe — DIT Project
// Made by Sohail Ahmad, Ali & Tanzel

const WIN_LINES = [
  { combo: [0, 1, 2], coords: [22, 48, 278, 48] },
  { combo: [3, 4, 5], coords: [22, 150, 278, 150] },
  { combo: [6, 7, 8], coords: [22, 252, 278, 252] },
  { combo: [0, 3, 6], coords: [48, 22, 48, 278] },
  { combo: [1, 4, 7], coords: [150, 22, 150, 278] },
  { combo: [2, 5, 8], coords: [252, 22, 252, 278] },
  { combo: [0, 4, 8], coords: [28, 28, 272, 272] },
  { combo: [2, 4, 6], coords: [272, 28, 28, 272] }
];

const STORAGE_KEYS = {
  theme: "ttt_theme_v1",
  sound: "ttt_sound_v1"
};

// DOM Elements
const setupScreen = document.getElementById("setupScreen");
const gameScreen = document.getElementById("gameScreen");
const startForm = document.getElementById("startForm");
const modeButtons = Array.from(document.querySelectorAll(".seg-btn"));
const player1Input = document.getElementById("player1Input");
const player2Input = document.getElementById("player2Input");
const player2Group = document.getElementById("player2Group");
const difficultyGroup = document.getElementById("difficultyGroup");
const difficultySelect = document.getElementById("difficultySelect");

const cells = Array.from(document.querySelectorAll(".cell"));
const statusText = document.getElementById("statusText");
const statusDot = document.getElementById("statusDot");
const scoreXEl = document.getElementById("scoreX");
const scoreOEl = document.getElementById("scoreO");
const scoreDrawEl = document.getElementById("scoreDraw");
const labelXEl = document.getElementById("labelX");
const labelOEl = document.getElementById("labelO");
const tileX = document.getElementById("tileX");
const tileO = document.getElementById("tileO");
const winOverlay = document.getElementById("winOverlay");
const winLine = document.getElementById("winLine");
const newRoundBtn = document.getElementById("newRoundBtn");
const changePlayersBtn = document.getElementById("changePlayersBtn");

const winnerModal = document.getElementById("winnerModal");
const modalBadge = document.getElementById("modalBadge");
const modalLabel = document.getElementById("modalLabel");
const modalTitle = document.getElementById("modalTitle");
const modalSub = document.getElementById("modalSub");
const modalPlayAgainBtn = document.getElementById("modalPlayAgainBtn");
const modalCloseBtn = document.getElementById("modalCloseBtn");

const themeToggle = document.getElementById("themeToggle");
const soundToggle = document.getElementById("soundToggle");

// Game State
let board = Array(9).fill(null);
let currentPlayer = "X";
let gameMode = "pvp"; // "pvp" (default) or "cpu"
let difficulty = "medium";
let playerNames = { X: "Player 1", O: "Player 2" };
let scores = { X: 0, O: 0, draw: 0 };
let gameOver = false;
let isCpuThinking = false;
let cpuTimerId = null;
let modalTimerId = null;

let soundEnabled = localStorage.getItem(STORAGE_KEYS.sound) !== "off";
let audioCtx = null;

// --- Init ---
function init() {
  applySavedTheme();
  updateSoundButton();
  bindEvents();
}

function applySavedTheme() {
  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
  if (savedTheme === "light" || savedTheme === "dark") {
    document.documentElement.setAttribute("data-theme", savedTheme);
  }
}

function bindEvents() {
  // Mode switch on setup screen
  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      gameMode = btn.dataset.mode;
      modeButtons.forEach((b) => b.classList.toggle("active", b === btn));

      const isCpu = gameMode === "cpu";
      player2Group.classList.toggle("hidden", isCpu);
      difficultyGroup.classList.toggle("hidden", !isCpu);
    });
  });

  // Start Game form submit
  startForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const p1 = player1Input.value.trim() || "Player 1";
    const p2 = gameMode === "cpu" ? "Computer" : (player2Input.value.trim() || "Player 2");

    playerNames = { X: p1, O: p2 };
    difficulty = difficultySelect.value;
    scores = { X: 0, O: 0, draw: 0 };

    updateLabels();
    renderScoreboard();
    setupScreen.classList.add("hidden");
    gameScreen.classList.remove("hidden");
    startNewRound();
  });

  // Board clicks
  cells.forEach((cell) => {
    cell.addEventListener("click", () => {
      handleCellMove(Number(cell.dataset.index));
    });
  });

  // Buttons
  newRoundBtn.addEventListener("click", startNewRound);

  changePlayersBtn.addEventListener("click", () => {
    clearTimers();
    hideWinnerModal();
    gameScreen.classList.add("hidden");
    setupScreen.classList.remove("hidden");
  });

  modalPlayAgainBtn.addEventListener("click", () => {
    hideWinnerModal();
    startNewRound();
  });

  modalCloseBtn.addEventListener("click", hideWinnerModal);

  winnerModal.addEventListener("click", (e) => {
    if (e.target === winnerModal) hideWinnerModal();
  });

  // Theme & sound toggles
  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, next);
    } catch {}
  });

  soundToggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    updateSoundButton();
    try {
      localStorage.setItem(STORAGE_KEYS.sound, soundEnabled ? "on" : "off");
    } catch {}
    if (soundEnabled) playTone(520, 0.06, "sine");
  });
}

function clearTimers() {
  if (cpuTimerId) {
    clearTimeout(cpuTimerId);
    cpuTimerId = null;
  }
  if (modalTimerId) {
    clearTimeout(modalTimerId);
    modalTimerId = null;
  }
}

function updateSoundButton() {
  soundToggle.classList.toggle("muted", !soundEnabled);
  soundToggle.title = soundEnabled ? "Sound On" : "Sound Muted";
}

function updateLabels() {
  labelXEl.textContent = `${playerNames.X} (X)`;
  labelOEl.textContent = `${playerNames.O} (O)`;
}

function renderScoreboard() {
  scoreXEl.textContent = scores.X;
  scoreOEl.textContent = scores.O;
  scoreDrawEl.textContent = scores.draw;
}

// --- Round Flow ---
function startNewRound() {
  clearTimers();
  hideWinnerModal();

  board = Array(9).fill(null);
  currentPlayer = "X";
  gameOver = false;
  isCpuThinking = false;

  cells.forEach((cell) => {
    cell.innerHTML = "";
    cell.disabled = false;
    cell.classList.remove("win-x", "win-o");
  });

  winOverlay.classList.remove("visible");
  updateTurnUI();
}

function handleCellMove(index) {
  if (gameOver || isCpuThinking || board[index] !== null) return;
  if (gameMode === "cpu" && currentPlayer === "O") return;

  placeMark(index, currentPlayer);

  if (!gameOver && gameMode === "cpu" && currentPlayer === "O") {
    scheduleCpuMove();
  }
}

function placeMark(index, player) {
  board[index] = player;
  const cell = cells[index];
  cell.innerHTML = createMarkSVG(player);
  cell.disabled = true;

  playTone(player === "X" ? 440 : 350, 0.07, "triangle");

  const winResult = checkWinner(board);
  if (winResult) {
    finishWithWin(winResult);
    return;
  }

  if (board.every((val) => val !== null)) {
    finishWithDraw();
    return;
  }

  currentPlayer = currentPlayer === "X" ? "O" : "X";
  updateTurnUI();
}

function finishWithWin(winResult) {
  gameOver = true;
  const { winner, combo, coords } = winResult;
  const winnerName = playerNames[winner];

  scores[winner] += 1;
  renderScoreboard();

  combo.forEach((idx) => {
    cells[idx].classList.add(winner === "X" ? "win-x" : "win-o");
  });

  cells.forEach((cell) => {
    cell.disabled = true;
  });

  drawWinLine(coords, winner);

  tileX.classList.remove("active-turn");
  tileO.classList.remove("active-turn");
  statusDot.className = `status-dot ${winner === "O" ? "o-turn" : ""}`;
  statusText.textContent = `${winnerName} is the Winner!`;

  playWinChime(gameMode === "cpu" && winner === "O");

  // Show Winner Pop-up right after the win line draws
  modalTimerId = setTimeout(() => {
    showWinnerModal({
      type: winner,
      label: "Winner",
      title: `${winnerName} is the Winner!`,
      sub: `Won the round playing as ${winner}`
    });
  }, 420);
}

function finishWithDraw() {
  gameOver = true;
  scores.draw += 1;
  renderScoreboard();

  tileX.classList.remove("active-turn");
  tileO.classList.remove("active-turn");
  statusDot.className = "status-dot draw-state";
  statusText.textContent = "It's a Draw!";

  playTone(280, 0.14, "sine");

  modalTimerId = setTimeout(() => {
    showWinnerModal({
      type: "draw",
      label: "Match Tied",
      title: "It's a Draw!",
      sub: `${playerNames.X} and ${playerNames.O} tied this round`
    });
  }, 300);
}

function updateTurnUI() {
  tileX.classList.toggle("active-turn", currentPlayer === "X");
  tileO.classList.toggle("active-turn", currentPlayer === "O");
  statusDot.className = `status-dot ${currentPlayer === "O" ? "o-turn" : ""}`;

  if (gameMode === "cpu" && currentPlayer === "O") {
    statusText.textContent = "Computer is thinking...";
  } else {
    statusText.textContent = `${playerNames[currentPlayer]}'s turn (${currentPlayer})`;
  }
}

// --- Winner Pop-Up ---
function showWinnerModal({ type, label, title, sub }) {
  modalBadge.className = "modal-badge";
  if (type === "O") modalBadge.classList.add("winner-o");
  if (type === "draw") modalBadge.classList.add("draw");

  modalLabel.textContent = label;
  modalTitle.textContent = title;
  modalSub.textContent = sub;
  winnerModal.classList.remove("hidden");
}

function hideWinnerModal() {
  winnerModal.classList.add("hidden");
}

// --- SVG Marks & Win Line ---
function createMarkSVG(player) {
  if (player === "X") {
    return `
      <svg class="mark-svg" viewBox="0 0 100 100" aria-hidden="true">
        <line class="stroke-x" x1="18" y1="18" x2="82" y2="82"></line>
        <line class="stroke-x stroke-x-2" x1="82" y1="18" x2="18" y2="82"></line>
      </svg>
    `;
  }

  return `
    <svg class="mark-svg" viewBox="0 0 100 100" aria-hidden="true">
      <circle class="stroke-o" cx="50" cy="50" r="34"></circle>
    </svg>
  `;
}

function drawWinLine(coords, winner) {
  const [x1, y1, x2, y2] = coords;
  const strokeColor =
    winner === "X"
      ? getComputedStyle(document.documentElement).getPropertyValue("--x-color").trim()
      : getComputedStyle(document.documentElement).getPropertyValue("--o-color").trim();

  winLine.setAttribute("x1", x1);
  winLine.setAttribute("y1", y1);
  winLine.setAttribute("x2", x2);
  winLine.setAttribute("y2", y2);
  winLine.setAttribute("stroke", strokeColor);

  winOverlay.classList.remove("visible");
  void winOverlay.offsetWidth;
  winOverlay.classList.add("visible");
}

function checkWinner(state) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line.combo;
    if (state[a] && state[a] === state[b] && state[a] === state[c]) {
      return { winner: state[a], combo: line.combo, coords: line.coords };
    }
  }
  return null;
}

// --- Computer AI ---
function scheduleCpuMove() {
  isCpuThinking = true;
  updateTurnUI();

  cpuTimerId = setTimeout(() => {
    const move = chooseCpuMove();
    isCpuThinking = false;
    cpuTimerId = null;
    if (move !== -1 && !gameOver) {
      placeMark(move, "O");
    }
  }, 360);
}

function getEmptyIndices(state) {
  const indices = [];
  for (let i = 0; i < state.length; i++) {
    if (state[i] === null) indices.push(i);
  }
  return indices;
}

function chooseCpuMove() {
  const empty = getEmptyIndices(board);
  if (empty.length === 0) return -1;

  if (difficulty === "easy") {
    return empty[Math.floor(Math.random() * empty.length)];
  }

  if (difficulty === "medium" && Math.random() < 0.35) {
    return empty[Math.floor(Math.random() * empty.length)];
  }

  return findBestMoveMinimax(board, "O", "X");
}

function findBestMoveMinimax(state, aiPlayer, oppPlayer) {
  let bestScore = -Infinity;
  let bestMove = -1;

  for (const index of getEmptyIndices(state)) {
    state[index] = aiPlayer;
    const score = minimax(state, 0, false, aiPlayer, oppPlayer);
    state[index] = null;

    if (score > bestScore) {
      bestScore = score;
      bestMove = index;
    }
  }

  return bestMove;
}

function minimax(state, depth, isMaximizing, aiPlayer, oppPlayer) {
  const result = checkWinner(state);
  if (result) {
    return result.winner === aiPlayer ? 10 - depth : depth - 10;
  }

  const empty = getEmptyIndices(state);
  if (empty.length === 0) return 0;

  if (isMaximizing) {
    let best = -Infinity;
    for (const index of empty) {
      state[index] = aiPlayer;
      best = Math.max(best, minimax(state, depth + 1, false, aiPlayer, oppPlayer));
      state[index] = null;
    }
    return best;
  } else {
    let best = Infinity;
    for (const index of empty) {
      state[index] = oppPlayer;
      best = Math.min(best, minimax(state, depth + 1, true, aiPlayer, oppPlayer));
      state[index] = null;
    }
    return best;
  }
}

// --- Web Audio Feedback ---
function playTone(frequency, duration, type = "sine") {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);

    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {}
}

function playWinChime(isLoss) {
  if (!soundEnabled) return;
  const notes = isLoss ? [330, 262] : [523.25, 659.25, 783.99];
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.14, "sine"), i * 95);
  });
}

init();
