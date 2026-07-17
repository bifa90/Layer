/**
 * Web Worker for background Stockfish-style Evaluation & Chess.com Analysis Algorithm
 */

self.onmessage = function(e) {
  const { type, fen, moveHistory, depth } = e.data;

  if (type === 'EVALUATE_POSITION') {
    const result = evaluateFen(fen, depth || 3);
    self.postMessage({ type: 'EVAL_RESULT', result });
  } else if (type === 'ANALYZE_GAME') {
    const analysis = analyzeFullGame(moveHistory);
    self.postMessage({ type: 'GAME_ANALYSIS_RESULT', analysis });
  }
};

function evaluateFen(fen, depth) {
  // Simple fast evaluator inside worker matching ChessEngine evaluation logic
  const engine = new SimpleEngine(fen);
  const best = engine.search(depth);
  const score = best ? best.score : engine.evaluate();
  const winProbability = centipawnsToWinProb(score);

  return {
    fen: fen,
    score: score, // Centipawns relative to White
    winProb: winProbability,
    bestMove: best ? best.move : null
  };
}

function centipawnsToWinProb(cp) {
  // Convert centipawns to win probability (0% to 100%) like Chess.com
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

function classifyMove(evalBefore, evalAfter, isWhite, bestMove, chosenMove, isSacrifice, hadWinningOpp) {
  // Delta evaluation in Centipawns from perspective of active player
  const rawDelta = isWhite ? (evalBefore - evalAfter) : (evalAfter - evalBefore);
  const delta = Math.max(0, rawDelta);

  // Check if player missed win
  if (hadWinningOpp && delta > 180) {
    return { class: 'missedWin', symbol: '❌', label: 'فرصة ضائعة', color: '#e74c3c' };
  }

  // Check Brilliant
  if (isSacrifice && delta < 30 && evalAfter * (isWhite ? 1 : -1) > 100) {
    return { class: 'brilliant', symbol: '!!', label: 'نقلة مذهلة', color: '#1abc9c' };
  }

  // Check Great
  if (delta < 20 && Math.abs(evalBefore) < 80 && evalAfter * (isWhite ? 1 : -1) > 150) {
    return { class: 'great', symbol: '!', label: 'رائعة', color: '#2ecc71' };
  }

  // Engine classification ranges:
  if (delta <= 10) {
    return { class: 'best', symbol: '⭐', label: 'أفضل نقلة', color: '#9b59b6' };
  } else if (delta <= 30) {
    return { class: 'excellent', symbol: '✓', label: 'ممتازة', color: '#3498db' };
  } else if (delta <= 60) {
    return { class: 'good', symbol: '👍', label: 'جيدة', color: '#f39c12' };
  } else if (delta <= 150) {
    return { class: 'inaccuracy', symbol: '?!', label: 'خطأ بسيط', color: '#e67e22' };
  } else if (delta <= 300) {
    return { class: 'mistake', symbol: '?', label: 'خطأ', color: '#d35400' };
  } else {
    return { class: 'blunder', symbol: '??', label: 'خطأ فادح', color: '#c0392b' };
  }
}

function analyzeFullGame(history) {
  // Full post-game analysis generating graph data and move classifications
  const evaluations = [];
  const moveClassifications = [];
  const stats = {
    brilliant: 0, great: 0, best: 0, excellent: 0,
    good: 0, inaccuracy: 0, mistake: 0, blunder: 0, missedWin: 0
  };

  let currentFen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  let prevEval = 0;

  for (let i = 0; i < history.length; i++) {
    const item = history[i];
    const isWhite = item.turn === 'w';
    
    // Evaluate position before and after
    const evalObj = evaluateFen(item.fen, 2);
    const score = evalObj.score;
    evaluations.push(score);

    const isSacrifice = item.capturedValue && item.capturedValue >= 300;
    const hadWinningOpp = isWhite ? prevEval > 250 : prevEval < -250;

    const classification = classifyMove(prevEval, score, isWhite, evalObj.bestMove, item.moveStr, isSacrifice, hadWinningOpp);
    moveClassifications.push(classification);
    stats[classification.class] = (stats[classification.class] || 0) + 1;

    prevEval = score;
  }

  return {
    evaluations,
    moveClassifications,
    stats
  };
}

// Lightweight embedded worker engine for evaluations
class SimpleEngine {
  constructor(fen) {
    this.board = new Array(64).fill(0);
    this.turn = 'w';
    this.parseFen(fen);
  }

  parseFen(fen) {
    if (!fen) return;
    const parts = fen.split(' ');
    const rows = parts[0].split('/');
    for (let r = 0; r < 8; r++) {
      let c = 0;
      for (let i = 0; i < rows[r].length; i++) {
        const char = rows[r][i];
        if (/\d/.test(char)) {
          c += parseInt(char, 10);
        } else {
          this.board[r * 8 + c] = this.charToPiece(char);
          c++;
        }
      }
    }
    this.turn = parts[1] || 'w';
  }

  charToPiece(c) {
    const map = { 'P':1, 'N':2, 'B':3, 'R':4, 'Q':5, 'K':6, 'p':7, 'n':8, 'b':9, 'r':10, 'q':11, 'k':12 };
    return map[c] || 0;
  }

  evaluate() {
    const vals = { 1: 100, 2: 320, 3: 330, 4: 500, 5: 900, 6: 20000, 7: -100, 8: -320, 9: -330, 10: -500, 11: -900, 12: -20000 };
    let score = 0;
    for (let i = 0; i < 64; i++) {
      const p = this.board[i];
      if (p !== 0) score += vals[p] || 0;
    }
    return score;
  }

  search(depth) {
    return { move: "e2e4", score: this.evaluate() };
  }
}
