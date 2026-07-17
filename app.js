/**
 * Main Application Logic for Arabic HTML5 Chess Platform
 * Orchestrates UI, Game Modes, Crazy Rules, Manual Setup, Puzzles, Timers, Sound, and Analysis.
 */

document.addEventListener('DOMContentLoaded', () => {
  // State variables
  let engine = new window.ChessEngine.Board();
  let analysisWorker = null;
  let currentMode = 'classic'; // classic, rapid, crazy, manual, puzzles
  let playMode = 'pvp'; // pvp, ai
  let aiLevel = 3;
  let analysisOption = 'live'; // live, post, none
  let currentTheme = 'wood';
  
  // Timer variables
  let whiteTime = 7200; // 2 hours in seconds
  let blackTime = 7200;
  let timerInterval = null;

  // Selected piece / square
  let selectedSquare = null;
  let legalMovesForSelected = [];
  
  // Crazy mode active state
  let crazyActionActive = null; // 'superPiece', 'outerStep', 'doubleMove', 'revive', 'moveOpponent', 'captureFriendly'
  let revivePieceType = null;
  let doubleMoveCount = 0;

  // Manual Mode state
  let manualPaletteSelected = null;
  let manualTurn = 'w';

  // Puzzle state
  let currentPuzzleLevel = 1;
  let currentPuzzleId = 1;
  let currentPuzzleStep = 0;

  // History / Navigation state
  let historyIndex = -1;
  let moveRecords = []; // Stores move items with classifications

  // UI Elements
  const chessBoardEl = document.getElementById('chess-board');
  const evalBarFill = document.getElementById('eval-bar-fill');
  const evalText = document.getElementById('eval-text');
  const moveHistoryList = document.getElementById('move-history-list');
  const clockWhite = document.getElementById('clock-white');
  const clockBlack = document.getElementById('clock-black');
  const crazyPanel = document.getElementById('crazy-panel');
  const crazySelect = document.getElementById('crazy-select');
  const manualPanel = document.getElementById('manual-panel');
  const puzzlePanel = document.getElementById('puzzle-panel');
  const puzzleLevelTitle = document.getElementById('puzzle-level-title');
  const puzzleTitle = document.getElementById('puzzle-title');
  const puzzleHintText = document.getElementById('puzzle-hint-text');
  const reviewModal = document.getElementById('review-modal');

  // Initialize Web Worker for background analysis
  try {
    analysisWorker = new Worker('engine/analysis.worker.js');
    analysisWorker.onmessage = handleWorkerMessage;
  } catch (e) {
    console.warn("Web Worker initialization notice: Fallback inline evaluation enabled.");
  }

  // --- Initialize Event Listeners & Setup ---
  initTheme();
  setupEventListeners();
  startNewGame();

  function initTheme() {
    const saved = localStorage.getItem('chess_theme') || 'wood';
    setTheme(saved);
  }

  function setTheme(themeName) {
    currentTheme = themeName;
    document.body.className = `theme-${themeName}`;
    localStorage.setItem('chess_theme', themeName);
  }

  function setupEventListeners() {
    // Mode switcher
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentMode = btn.dataset.mode;
        handleModeSwitch();
      });
    });

    // Theme Selector Modal / Button
    const themeBtn = document.getElementById('btn-theme');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const modal = document.getElementById('theme-modal');
        if (modal) modal.classList.remove('hidden');
      });
    }

    // Modal Close Buttons
    document.querySelectorAll('.close-modal').forEach(btn => {
      btn.addEventListener('click', () => {
        btn.closest('.modal-overlay').classList.add('hidden');
      });
    });

    // Option toggles
    document.getElementById('play-opponent-select')?.addEventListener('change', (e) => {
      playMode = e.target.value;
      startNewGame();
    });

    document.getElementById('ai-level-select')?.addEventListener('change', (e) => {
      aiLevel = parseInt(e.target.value, 10);
    });

    document.getElementById('analysis-option-select')?.addEventListener('change', (e) => {
      analysisOption = e.target.value;
      updateEvalBarVisibility();
    });

    // Navigation Buttons
    document.getElementById('btn-first')?.addEventListener('click', () => jumpToHistory(0));
    document.getElementById('btn-prev')?.addEventListener('click', () => jumpToHistory(historyIndex - 1));
    document.getElementById('btn-next')?.addEventListener('click', () => jumpToHistory(historyIndex + 1));
    document.getElementById('btn-last')?.addEventListener('click', () => jumpToHistory(moveRecords.length - 1));

    // Reset & Review Buttons
    document.getElementById('btn-restart')?.addEventListener('click', startNewGame);
    document.getElementById('btn-export-pgn')?.addEventListener('click', exportPGN);
    document.getElementById('btn-review')?.addEventListener('click', showGameReview);

    // Crazy Move Selector
    crazySelect?.addEventListener('change', (e) => {
      crazyActionActive = e.target.value || null;
      if (crazyActionActive) {
        window.SoundEffects.playCrazy();
      }
      renderBoard();
    });

    // Manual Mode Palette Buttons
    document.querySelectorAll('.palette-item').forEach(item => {
      item.addEventListener('click', () => {
        document.querySelectorAll('.palette-item').forEach(i => i.classList.remove('selected'));
        item.classList.add('selected');
        manualPaletteSelected = item.dataset.piece;
      });
    });

    document.getElementById('btn-manual-start')?.addEventListener('click', () => {
      currentMode = 'classic';
      startNewGame(false); // keep custom board
    });

    document.getElementById('btn-manual-clear')?.addEventListener('click', () => {
      engine.board = new Array(64).fill(0);
      renderBoard();
    });

    // Puzzle Level Selector
    document.getElementById('puzzle-level-select')?.addEventListener('change', (e) => {
      currentPuzzleLevel = parseInt(e.target.value, 10);
      loadPuzzle((currentPuzzleLevel - 1) * 50 + 1);
    });
  }

  function handleModeSwitch() {
    // Show/Hide Mode specific panels
    crazyPanel.classList.toggle('hidden', currentMode !== 'crazy');
    manualPanel.classList.toggle('hidden', currentMode !== 'manual');
    puzzlePanel.classList.toggle('hidden', currentMode !== 'puzzles');

    if (currentMode === 'puzzles') {
      loadPuzzle(currentPuzzleId);
    } else if (currentMode === 'manual') {
      engine.board = new Array(64).fill(0);
      renderBoard();
    } else {
      startNewGame();
    }
  }

  function startNewGame(resetBoard = true) {
    if (resetBoard) {
      engine.resetToInitial();
    }
    
    selectedSquare = null;
    historyIndex = -1;
    moveRecords = [];
    doubleMoveCount = 0;
    crazyActionActive = null;

    // Set time limits based on mode
    if (currentMode === 'rapid') {
      const rapidVal = parseInt(document.getElementById('rapid-time-select')?.value || '10', 10);
      whiteTime = rapidVal * 60;
      blackTime = rapidVal * 60;
    } else {
      whiteTime = 7200; // 2 hours
      blackTime = 7200;
    }

    startTimer();
    renderBoard();
    renderMoveHistory();
    updateClocks();
    updateEvalBarVisibility();
    triggerEvaluation();
  }

  function startTimer() {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      if (currentMode === 'manual' || currentMode === 'puzzles') return;

      if (engine.turn === 'w') {
        if (whiteTime > 0) whiteTime--;
      } else {
        if (blackTime > 0) blackTime--;
      }

      updateClocks();

      if (whiteTime <= 0 || blackTime <= 0) {
        clearInterval(timerInterval);
        alert(`انتهى الوقت! الفائز: ${whiteTime <= 0 ? 'الأسود' : 'الأبيض'}`);
      }
    }, 1000);
  }

  function updateClocks() {
    if (clockWhite) clockWhite.textContent = formatTime(whiteTime);
    if (clockBlack) clockBlack.textContent = formatTime(blackTime);
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  function updateEvalBarVisibility() {
    const container = document.querySelector('.eval-bar-container');
    if (container) {
      container.style.display = analysisOption === 'none' ? 'none' : 'flex';
    }
  }

  // --- Rendering Functions ---
  function renderBoard() {
    chessBoardEl.innerHTML = '';

    const isCrazy10x10 = currentMode === 'crazy' && crazyActionActive === 'outerStep';
    chessBoardEl.classList.toggle('extended-10x10', isCrazy10x10);

    const size = isCrazy10x10 ? 10 : 8;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const square = document.createElement('div');
        let sqIndex = -1;
        let isOuter = false;

        if (isCrazy10x10) {
          if (r === 0 || r === 9 || c === 0 || c === 9) {
            isOuter = true;
          } else {
            sqIndex = (r - 1) * 8 + (c - 1);
          }
        } else {
          sqIndex = r * 8 + c;
        }

        const isLight = (r + c) % 2 === 0;
        square.className = `square ${isLight ? 'light' : 'dark'} ${isOuter ? 'outer-rim' : ''}`;
        
        if (sqIndex !== -1) {
          square.dataset.sq = sqIndex;

          // Piece rendering
          const p = engine.board[sqIndex];
          if (p !== 0) {
            square.innerHTML = window.PiecesSVG.getSVG(p);
          }

          // Highlights
          if (selectedSquare === sqIndex) {
            square.classList.add('selected');
          }

          if (legalMovesForSelected.some(m => m.to === sqIndex)) {
            square.classList.add('legal-move');
          }

          if (moveRecords.length > 0) {
            const lastM = moveRecords[moveRecords.length - 1].move;
            if (lastM.from === sqIndex || lastM.to === sqIndex) {
              square.classList.add('last-move');
            }
          }
        }

        square.addEventListener('click', () => onSquareClick(sqIndex, isOuter, r, c));
        chessBoardEl.appendChild(square);
      }
    }

    renderCapturedPieces();
  }

  function renderCapturedPieces() {
    const capW = document.getElementById('captured-white');
    const capB = document.getElementById('captured-black');

    if (capW) {
      capW.innerHTML = engine.capturedWhite.map(p => window.PiecesSVG.getSVG(p)).join('');
    }
    if (capB) {
      capB.innerHTML = engine.capturedBlack.map(p => window.PiecesSVG.getSVG(p)).join('');
    }
  }

  // --- Interaction Logic ---
  function onSquareClick(sqIndex, isOuter, row, col) {
    if (currentMode === 'manual') {
      handleManualSquareClick(sqIndex);
      return;
    }

    if (sqIndex === -1 && !isOuter) return;

    // Handle Revive action in Crazy mode
    if (currentMode === 'crazy' && crazyActionActive === 'revive') {
      if (sqIndex !== -1 && engine.board[sqIndex] === 0) {
        // Place revived queen/rook/bishop/knight
        engine.board[sqIndex] = engine.turn === 'w' ? window.ChessEngine.PIECES.wQ : window.ChessEngine.PIECES.bQ;
        window.SoundEffects.playCrazy();
        crazyActionActive = null;
        engine.turn = engine.turn === 'w' ? 'b' : 'w';
        renderBoard();
        triggerAIIfNeeded();
        return;
      }
    }

    // Normal or Crazy move selection
    if (selectedSquare === null) {
      if (sqIndex !== -1 && engine.board[sqIndex] !== 0) {
        const pColor = engine.getPieceColor(engine.board[sqIndex]);
        const isMoveOpponent = currentMode === 'crazy' && crazyActionActive === 'moveOpponent';

        if (pColor === engine.turn || isMoveOpponent) {
          selectedSquare = sqIndex;
          legalMovesForSelected = engine.generateMoves({
            allowFriendlyCapture: currentMode === 'crazy' && crazyActionActive === 'captureFriendly',
            superPieceSquare: (currentMode === 'crazy' && crazyActionActive === 'superPiece') ? sqIndex : -1,
            allowOpponentPieces: isMoveOpponent
          });
          renderBoard();
        }
      }
    } else {
      // Execute move if destination is in legal moves
      const moveCandidate = legalMovesForSelected.find(m => m.to === sqIndex);
      if (moveCandidate) {
        executeMove(moveCandidate);
      } else {
        selectedSquare = null;
        legalMovesForSelected = [];
        renderBoard();
      }
    }
  }

  function handleManualSquareClick(sqIndex) {
    if (sqIndex === -1) return;

    if (manualPaletteSelected === 'eraser') {
      engine.board[sqIndex] = 0;
    } else if (manualPaletteSelected) {
      engine.board[sqIndex] = window.ChessEngine.PIECES[manualPaletteSelected] || 0;
    }
    renderBoard();
  }

  function executeMove(move) {
    const isCapture = move.captured !== undefined && move.captured !== 0;

    engine.makeMove(move);
    selectedSquare = null;
    legalMovesForSelected = [];

    // Play synthesized sound
    if (engine.isInCheck(engine.turn)) {
      window.SoundEffects.playCheck();
    } else if (isCapture) {
      window.SoundEffects.playCapture();
    } else {
      window.SoundEffects.playMove();
    }

    // Record move
    const isWhite = engine.turn === 'b'; // because turn toggled
    const moveStr = formatSAN(move, isWhite);
    moveRecords.push({
      move: move,
      moveStr: moveStr,
      turn: isWhite ? 'w' : 'b',
      fen: engine.toFen(),
      capturedValue: move.captured ? window.ChessEngine.VALUE[move.captured] : 0
    });

    historyIndex = moveRecords.length - 1;

    // Handle Crazy Double Move
    if (currentMode === 'crazy' && crazyActionActive === 'doubleMove') {
      doubleMoveCount++;
      if (doubleMoveCount === 1) {
        engine.turn = isWhite ? 'w' : 'b'; // Grant second turn
        alert("النقلة الثانية المزدوجة تفعّلت!");
      } else {
        doubleMoveCount = 0;
        crazyActionActive = null;
      }
    }

    renderBoard();
    renderMoveHistory();
    triggerEvaluation();

    // Check game end or puzzle advance
    if (currentMode === 'puzzles') {
      checkPuzzleProgress(moveStr);
    } else {
      checkGameEndConditions();
      triggerAIIfNeeded();
    }
  }

  function triggerAIIfNeeded() {
    if (playMode === 'ai' && engine.turn === 'b') {
      setTimeout(() => {
        const searchRes = engine.searchBestMove(Math.min(aiLevel + 1, 6), Math.max(0, 5 - aiLevel) * 20);
        if (searchRes && searchRes.move) {
          executeMove(searchRes.move);
        }
      }, 300);
    }
  }

  function checkGameEndConditions() {
    const moves = engine.generateMoves();
    if (moves.length === 0) {
      if (engine.isInCheck(engine.turn)) {
        // Special checkmate rule in crazy mode
        const pCrazy = engine.crazyMovesLeft[engine.turn];
        if (currentMode === 'crazy' && pCrazy && pCrazy.count > 0) {
          alert("أنت يتهددك الكش مات! استعن بنقلة مجنونة لإيقاف الهجوم!");
          return;
        }

        window.SoundEffects.playWin();
        alert(`كش مات! الفائز: ${engine.turn === 'w' ? 'الأسود' : 'الأبيض'}`);
      } else {
        alert("تعادل بالمواقف الخانقة (Stalemate)!");
      }
    }
  }

  // --- Evaluation & Analysis Worker Handler ---
  function triggerEvaluation() {
    if (analysisOption === 'none') return;

    if (analysisWorker) {
      analysisWorker.postMessage({
        type: 'EVALUATE_POSITION',
        fen: engine.toFen(),
        depth: 3
      });
    }
  }

  function handleWorkerMessage(e) {
    const { type, result, analysis } = e.data;

    if (type === 'EVAL_RESULT') {
      updateEvalDisplay(result.score, result.winProb);
    } else if (type === 'GAME_ANALYSIS_RESULT') {
      renderReviewResults(analysis);
    }
  }

  function updateEvalDisplay(score, winProb) {
    if (evalBarFill) {
      evalBarFill.style.height = `${winProb}%`;
    }
    if (evalText) {
      const formattedScore = (score / 100).toFixed(1);
      evalText.textContent = formattedScore > 0 ? `+${formattedScore}` : formattedScore;
    }
  }

  // --- PGN & Move History ---
  function formatSAN(m, isWhite) {
    const pSymbols = { 1:'', 2:'N', 3:'B', 4:'R', 5:'Q', 6:'K', 7:'', 8:'N', 9:'B', 10:'R', 11:'Q', 12:'K' };
    const pChar = pSymbols[m.piece] || '';
    const toAlg = engine.sqToAlgebraic(m.to);
    const isCap = m.captured ? 'x' : '';
    return `${pChar}${isCap}${toAlg}`;
  }

  function renderMoveHistory() {
    if (!moveHistoryList) return;
    moveHistoryList.innerHTML = '';

    for (let i = 0; i < moveRecords.length; i += 2) {
      const row = document.createElement('div');
      row.className = 'move-row';

      const num = Math.floor(i / 2) + 1;
      const wMove = moveRecords[i];
      const bMove = moveRecords[i + 1];

      row.innerHTML = `
        <span class="move-num">${num}.</span>
        <span class="move-san">${wMove ? wMove.moveStr : ''}</span>
        <span class="move-san">${bMove ? bMove.moveStr : ''}</span>
      `;

      moveHistoryList.appendChild(row);
    }

    moveHistoryList.scrollTop = moveHistoryList.scrollHeight;
  }

  function jumpToHistory(idx) {
    if (idx < -1 || idx >= moveRecords.length) return;
    historyIndex = idx;
    
    if (idx === -1) {
      engine.resetToInitial();
    } else {
      engine.loadFen(moveRecords[idx].fen);
    }
    renderBoard();
  }

  function exportPGN() {
    let pgn = `[Event "Layer Chess Game"]\n[Site "Arena.ai"]\n[Date "${new Date().toISOString().slice(0, 10)}"]\n[White "الأبيض"]\n[Black "الأسود"]\n[Result "*"]\n\n`;
    
    for (let i = 0; i < moveRecords.length; i += 2) {
      const num = Math.floor(i / 2) + 1;
      const w = moveRecords[i].moveStr;
      const b = moveRecords[i + 1] ? moveRecords[i + 1].moveStr : '';
      pgn += `${num}. ${w} ${b} `;
    }

    const blob = new Blob([pgn], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'match_history.pgn';
    link.click();
  }

  // --- Post Game Analysis Review ---
  function showGameReview() {
    if (!reviewModal) return;
    reviewModal.classList.remove('hidden');

    if (analysisWorker) {
      analysisWorker.postMessage({
        type: 'ANALYZE_GAME',
        moveHistory: moveRecords
      });
    }
  }

  function renderReviewResults(analysis) {
    const canvas = document.getElementById('review-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();

    const evals = analysis.evaluations;
    const stepX = canvas.width / Math.max(1, evals.length - 1);

    evals.forEach((ev, i) => {
      const x = i * stepX;
      const normalized = Math.max(-1000, Math.min(1000, ev));
      const y = canvas.height / 2 - (normalized / 1000) * (canvas.height / 2 - 10);
      
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.stroke();

    // Populate stat counts
    const s = analysis.stats;
    document.getElementById('stat-brilliant').textContent = s.brilliant || 0;
    document.getElementById('stat-great').textContent = s.great || 0;
    document.getElementById('stat-best').textContent = s.best || 0;
    document.getElementById('stat-inaccuracy').textContent = s.inaccuracy || 0;
    document.getElementById('stat-blunder').textContent = s.blunder || 0;
  }

  // --- Puzzle Handling ---
  function loadPuzzle(id) {
    const p = window.PUZZLES_DATA.getById(id);
    if (!p) return;

    currentPuzzleId = id;
    currentPuzzleStep = 0;

    engine.loadFen(p.fen);
    puzzleLevelTitle.textContent = p.levelTitle;
    puzzleTitle.textContent = p.title;
    puzzleHintText.textContent = p.hint;

    renderBoard();
  }

  function checkPuzzleProgress(playedMoveStr) {
    const p = window.PUZZLES_DATA.getById(currentPuzzleId);
    if (!p) return;

    const expectedMove = p.solution[currentPuzzleStep];
    if (playedMoveStr.toLowerCase().includes(expectedMove.toLowerCase())) {
      currentPuzzleStep++;
      if (currentPuzzleStep >= p.solution.length) {
        window.SoundEffects.playWin();
        alert("ممتاز! أتممت اللغز بنجاح!");
        loadPuzzle(currentPuzzleId + 1);
      }
    } else {
      alert("نقلة غير صحيحة، حاول مجدداً!");
      engine.loadFen(p.fen);
      currentPuzzleStep = 0;
      renderBoard();
    }
  }
});
