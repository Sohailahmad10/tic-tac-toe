# How the Tic-Tac-Toe Project Works (Start to End)

This guide explains **every file, every function/method, and the complete step-by-step flow** of the **Tic-Tac-Toe — DIT Project** (`d:\LinkIN\tic-tac-toe\`), written so you can easily read, customize, and explain it in interviews or viva exams.

---

## 1. Project Folder Structure

| File | Role |
| :--- | :--- |
| `index.html` | Page structure: header, Start New Game screen (Player 1 & 2 name inputs), 3×3 game board, Winner Pop-Up Modal, and footer. |
| `style.css` | All visual styling: Dark/Light theme CSS variables, responsive layout, animated SVG `X`/`O` stroke drawing, winning strike-through line, and pop-up modal animations. |
| `script.js` | Complete game brain: state management, player turns, win/draw detection, Winner Pop-Up trigger, Computer AI (Minimax), and Web Audio sound effects. |
| `README.md` | Short summary for GitHub visitors. |

---

## 2. End-to-End Lifecycle (From Opening the Page to Winning)

```text
1. Browser loads index.html → applies style.css → runs script.js
2. init() runs at the bottom of script.js:
   - Restores saved Dark/Light theme from localStorage
   - Sets Sound toggle icon
   - Attaches all click/submit event listeners via bindEvents()
3. User sees the "Start New Game" screen:
   - Chooses "2 Players" (default) or "vs Computer"
   - Enters Player 1 Name (X) and Player 2 Name (O) [or Difficulty for CPU]
   - Clicks "Start Game"
4. Form submit handler runs:
   - Saves player names (defaults to "Player 1" / "Player 2" if left blank)
   - Resets scores to 0 / 0 / 0
   - Hides #setupScreen and shows #gameScreen
   - Calls startNewRound()
5. Player clicks a cell (0 to 8):
   - handleCellMove(index) checks if the move is legal
   - placeMark(index, player) stores "X" or "O" in board[index], draws animated SVG, plays click tone
   - Calls checkWinner(board):
       • If someone won  → finishWithWin()  → highlights cells → draws strike line → opens Winner Pop-Up
       • If board full   → finishWithDraw() → updates Draws score → opens Draw Pop-Up
       • Otherwise       → switches currentPlayer ("X" ↔ "O") and updates turn UI
   - If playing "vs Computer" and it's now "O"'s turn:
       • scheduleCpuMove() waits 360ms → chooseCpuMove() picks move → placeMark(move, "O")
6. Winner Pop-Up appears:
   - "Play Again" → hides pop-up and calls startNewRound() (keeps scoreboard)
   - "View Board" → hides pop-up so players can inspect the final board
   - "Change Players" → returns to Start New Game screen
```

---

## 3. How `index.html` & `style.css` Work Together

### Key HTML Sections (`index.html`)
- **`<header class="topbar">`**: App logo (`XO`), title, **Sound Toggle** (`#soundToggle`), and **Theme Toggle** (`#themeToggle`).
- **`#setupScreen`**: Shown first. Contains the mode switch (`2 Players` / `vs Computer`), `#player1Input`, `#player2Input`, `#difficultySelect`, and the **Start Game** submit button.
- **`#gameScreen`**: Hidden at start (`.hidden`), revealed after clicking **Start Game**. Contains:
  - **Scoreboard** (`#scoreX`, `#scoreDraw`, `#scoreO` + `#labelX`, `#labelO`)
  - **Turn Status Bar** (`#statusDot`, `#statusText`)
  - **3×3 Grid (`#board`)**: 9 `<button class="cell" data-index="0..8">` elements indexed like:
    ```text
    0 | 1 | 2
    ---------
    3 | 4 | 5
    ---------
    6 | 7 | 8
    ```
  - **SVG Win Overlay (`#winOverlay` / `#winLine`)**: Positioned directly over `#board` (`position: absolute; inset: 0; pointer-events: none;`) so clicks pass through to the cells, while a glowing strike-through line can draw across any winning row, column, or diagonal.
- **`#winnerModal`**: Full-screen blurred backdrop with a centered pop-up card displaying the trophy icon, winner's name (`#modalTitle`), subtitle (`#modalSub`), **Play Again**, and **View Board**.
- **`<footer class="footer">`**: `DIT Project — Made by Sohail Ahmad, Ali & Tanzel`.

### Key CSS Techniques (`style.css`)
- **Theme Switching**: All colors live in `:root` (Dark theme) and `[data-theme="light"]` (Light theme). Switching one attribute on `<html>` (`data-theme="light"` or `"dark"`) updates the entire UI instantly.
- **Animated `X` and `O` Drawing**: Uses `stroke-dasharray` and `stroke-dashoffset` with `@keyframes drawStroke`. When a cell gets its SVG markup, the stroke smoothly draws itself from 0% to 100%.
- **Animated Win Strike Line**: `#winLine` starts with `stroke-dashoffset: 420`. Adding `.visible` to `#winOverlay` transitions `stroke-dashoffset` to `0`, animating the line smoothly across the 3 winning cells.
- **Pop-Up Animation**: `#winnerModal` fades the backdrop (`fadeIn`) while `.modal-card` scales gently up (`popIn`).

---

## 4. Complete Method-by-Method Reference (`script.js`)

### Core Data & State Variables
- **`WIN_LINES`**: Array of all 8 winning patterns (3 rows, 3 columns, 2 diagonals). Each item stores:
  - `combo`: the 3 board indices (e.g., `[0, 1, 2]`)
  - `coords`: `[x1, y1, x2, y2]` coordinates inside the `300×300` SVG overlay for drawing the strike line.
- **`board`**: Array of 9 slots (`null`, `"X"`, or `"O"`).
- **`currentPlayer`**: `"X"` or `"O"`.
- **`gameMode`**: `"pvp"` (2 Players) or `"cpu"` (vs Computer).
- **`difficulty`**: `"easy"`, `"medium"`, or `"hard"` (Unbeatable).
- **`playerNames`**: `{ X: "Player 1", O: "Player 2" }` (updated from the start inputs).
- **`scores`**: `{ X: 0, O: 0, draw: 0 }`.
- **`gameOver` / `isCpuThinking`**: Boolean guards that prevent extra clicks after a round ends or while the computer is thinking.

---

### A. Initialization & Setup Methods

| Method | What It Does |
| :--- | :--- |
| `init()` | Entry point called when `script.js` loads. Calls `applySavedTheme()`, `updateSoundButton()`, and `bindEvents()`. |
| `applySavedTheme()` | Reads `localStorage.getItem("ttt_theme_v1")` and restores `"light"` or `"dark"` theme if previously saved. |
| `bindEvents()` | Attaches all event listeners: mode buttons (`2 Players` / `vs Computer`), Start Game form submission, all 9 board cell clicks, `New Round`, `Change Players`, modal `Play Again` / `View Board` / backdrop click, Theme toggle, and Sound toggle. |
| `clearTimers()` | Clears any active `cpuTimerId` or `modalTimerId` `setTimeout` timers so restarting or changing players mid-animation never causes a stray move or pop-up. |
| `updateSoundButton()` | Toggles the `.muted` CSS class and tooltip (`"Sound On"` / `"Sound Muted"`) on the speaker button. |
| `updateLabels()` | Updates `#labelX` and `#labelO` on the scoreboard to `<Player 1 Name> (X)` and `<Player 2 Name> (O)`. |
| `renderScoreboard()` | Writes `scores.X`, `scores.O`, and `scores.draw` into the scoreboard DOM elements. |

---

### B. Round & Gameplay Flow Methods

| Method | What It Does |
| :--- | :--- |
| `startNewRound()` | Clears timers and hides the modal, resets `board` to 9 `null`s, sets `currentPlayer = "X"`, re-enables all 9 cells, clears cell marks & win highlights, hides the SVG win line, and calls `updateTurnUI()`. |
| `handleCellMove(index)` | Triggered when a player clicks cell `0..8`. Ignores clicks if the game is over, CPU is thinking, cell is already filled, or it's CPU's turn. Calls `placeMark(index, currentPlayer)`, and if playing vs Computer and the round continues, calls `scheduleCpuMove()`. |
| `placeMark(index, player)` | Saves `player` into `board[index]`, inserts the animated SVG mark via `createMarkSVG(player)`, disables that cell, and plays a soft click tone. Then runs `checkWinner(board)` → calls `finishWithWin()` if won, `finishWithDraw()` if all 9 cells are full, or switches `currentPlayer` and calls `updateTurnUI()`. |
| `finishWithWin(winResult)` | Sets `gameOver = true`, adds 1 to `scores[winner]`, updates scoreboard, adds `.win-x` or `.win-o` highlight classes to the 3 winning cells, disables remaining cells, calls `drawWinLine()`, updates status text to `"<Name> is the Winner!"`, plays win chime, and opens the Winner Pop-Up Modal after a `420ms` delay (so players see the strike line draw first). |
| `finishWithDraw()` | Sets `gameOver = true`, increments `scores.draw`, updates status text to `"It's a Draw!"`, plays draw tone, and opens the Draw Pop-Up Modal after `300ms`. |
| `updateTurnUI()` | Highlights the active player's scoreboard tile (`.active-turn`), switches the status dot color (blue for `X`, pink for `O`), and updates `#statusText` (e.g., `"Sohail's turn (X)"` or `"Computer is thinking..."`). |

---

### C. Winner Pop-Up & Graphics Methods

| Method | What It Does |
| :--- | :--- |
| `showWinnerModal({ type, label, title, sub })` | Sets the trophy badge color (`X`, `O`, or `draw`), fills `#modalLabel`, `#modalTitle`, and `#modalSub`, and removes `.hidden` from `#winnerModal`. |
| `hideWinnerModal()` | Adds `.hidden` back to `#winnerModal` to close the pop-up. |
| `createMarkSVG(player)` | Returns inline SVG code for either `X` (two diagonal `<line>` elements) or `O` (one `<circle>` element) with CSS draw-animation classes. |
| `drawWinLine(coords, winner)` | Sets `x1, y1, x2, y2` and stroke color on `#winLine`, forces a browser layout reflow (`void winOverlay.offsetWidth`), and adds `.visible` so the strike-through animation plays smoothly every time. |
| `checkWinner(state)` | Loops through all 8 entries in `WIN_LINES`. If `state[a]`, `state[b]`, and `state[c]` are non-null and identical, returns `{ winner, combo, coords }`; otherwise returns `null`. |

---

### D. Computer AI Methods (`vs Computer` Mode)

| Method | What It Does |
| :--- | :--- |
| `scheduleCpuMove()` | Sets `isCpuThinking = true`, updates status to `"Computer is thinking..."`, waits `360ms` for a natural feel, gets a move from `chooseCpuMove()`, and calls `placeMark(move, "O")`. |
| `getEmptyIndices(state)` | Returns a list of indices (`0..8`) where `state[i] === null`. |
| `chooseCpuMove()` | Selects AI strategy by difficulty: **Easy** = random empty cell; **Medium** = 35% random / 65% Minimax; **Unbeatable** = 100% optimal move via `findBestMoveMinimax()`. |
| `findBestMoveMinimax(state, aiPlayer, oppPlayer)` | Tries placing `aiPlayer` in every empty cell, evaluates each resulting board with `minimax()`, undoes the trial move, and returns the cell index with the highest score. |
| `minimax(state, depth, isMaximizing, aiPlayer, oppPlayer)` | Classic recursive game-tree algorithm: simulates every future move until a win, loss, or draw. Scores AI win as `10 - depth` (prefers winning faster), human win as `depth - 10` (prefers delaying loss), and draw as `0`. On `Unbeatable`, the computer can never lose. |

---

### E. Sound Synthesis Methods (No MP3 Files Needed)

| Method | What It Does |
| :--- | :--- |
| `playTone(frequency, duration, type)` | Uses the browser's built-in **Web Audio API** (`AudioContext`, `OscillatorNode`, `GainNode`) to generate a clean, short sound wave at the given frequency (Hz) with a smooth fade-out. Skips silently if muted. |
| `playWinChime(isLoss)` | Plays a cheerful 3-note rising chime (`523Hz → 659Hz → 784Hz`) when a player wins, or a soft 2-note descending tone (`330Hz → 262Hz`) if the Computer wins. |

---

## 5. Quick Viva / Interview Q&A (Ready-to-Use Answers)

1. **"How do you check who won the game?"**  
   We store the board as a 9-element array (`0–8`) and keep an array `WIN_LINES` with the 8 possible 3-in-a-row combinations. After every move, `checkWinner()` checks whether all 3 indices in any combination hold the same non-null mark (`"X"` or `"O"`).

2. **"How does the Unbeatable computer opponent work?"**  
   It uses the **Minimax** recursive algorithm (`minimax()`). It explores all possible future moves, assigns `+10 - depth` for an AI win, `depth - 10` for an opponent win, and `0` for a draw, and picks the move that maximizes its worst-case outcome.

3. **"How did you animate the X, O, and winning line without external libraries?"**  
   Each mark and the winning strike line are inline **SVGs** animated using CSS `stroke-dasharray` and `stroke-dashoffset`.

4. **"How do the sound effects work with no audio files?"**  
   They are synthesized on the fly using the browser's built-in **Web Audio API** (`OscillatorNode` + `GainNode`), which keeps the app lightweight and zero-dependency.

5. **"How do Light/Dark mode and sound settings persist on refresh?"**  
   They are saved in browser **`localStorage`** (`ttt_theme_v1` and `ttt_sound_v1`) and restored inside `init()` on page load.

---

## 6. How to Publish Live on GitHub Pages (5 Steps)

1. Create a new public repository on GitHub named **`tic-tac-toe`** (at `https://github.com/Sohailahmad10`).
2. Upload the files from `d:\LinkIN\tic-tac-toe\` (`index.html`, `style.css`, `script.js`, `README.md`, and optionally `HOW_IT_WORKS.md`).
3. Open your repository **Settings → Pages**.
4. Under **Branch**, select **`main`** and folder **`/ (root)`**, then click **Save**.
5. After ~1 minute, your game will be live at **`https://sohailahmad10.github.io/tic-tac-toe/`** — ready to add to your LinkedIn **Projects** section!
