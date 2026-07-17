/**
 * Pure JavaScript Chess Engine supporting Standard Rules, FEN, Minimax AI (10 Levels),
 * and Extended Crazy Mode Rules.
 */

window.ChessEngine = (function() {
  const SQUARES = 64;
  const PIECES = {
    EMPTY: 0,
    wP: 1, wN: 2, wB: 3, wR: 4, wQ: 5, wK: 6,
    bP: 7, bN: 8, bB: 9, bR: 10, bQ: 11, bK: 12
  };

  const SYMBOLS = {
    1: 'P', 2: 'N', 3: 'B', 4: 'R', 5: 'Q', 6: 'K',
    7: 'p', 8: 'n', 9: 'b', 10: 'r', 11: 'q', 12: 'k'
  };

  const VALUE = {
    1: 100, 2: 320, 3: 330, 4: 500, 5: 900, 6: 20000,
    7: 100, 8: 320, 9: 330, 10: 500, 11: 900, 12: 20000
  };

  // Positional Piece-Square Tables for positional evaluation
  const pawnPST = [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
     5,  5, 10, 25, 25, 10,  5,  5,
     0,  0,  0, 20, 20,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-20,-20, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0
  ];

  const knightPST = [
    -50,-40,-30,-30,-30,-30,-40,-50,
    -40,-20,  0,  0,  0,  0,-20,-40,
    -30,  0, 10, 15, 15, 10,  0,-30,
    -30,  5, 15, 20, 20, 15,  5,-30,
    -30,  0, 15, 20, 20, 15,  0,-30,
    -30,  5, 10, 15, 15, 10,  5,-30,
    -40,-20,  0,  5,  5,  0,-20,-40,
    -50,-40,-30,-30,-30,-30,-40,-50
  ];

  const bishopPST = [
    -20,-10,-10,-10,-10,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5, 10, 10,  5,  0,-10,
    -10,  5,  5, 10, 10,  5,  5,-10,
    -10,  0, 10, 10, 10, 10,  0,-10,
    -10, 10, 10, 10, 10, 10, 10,-10,
    -10,  5,  0,  0,  0,  0,  5,-10,
    -20,-10,-10,-10,-10,-10,-10,-20
  ];

  const rookPST = [
      0,  0,  0,  0,  0,  0,  0,  0,
      5, 10, 10, 10, 10, 10, 10,  5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
      0,  0,  0,  5,  5,  0,  0,  0
  ];

  const queenPST = [
    -20,-10,-10, -5, -5,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5,  5,  5,  5,  0,-10,
     -5,  0,  5,  5,  5,  5,  0, -5,
      0,  0,  5,  5,  5,  5,  0, -5,
    -10,  5,  5,  5,  5,  5,  0,-10,
    -10,  0,  5,  0,  0,  0,  0,-10,
    -20,-10,-10, -5, -5,-10,-10,-20
  ];

  const kingPST = [
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -20,-30,-30,-40,-40,-30,-30,-20,
    -10,-20,-20,-20,-20,-20,-20,-10,
     20, 20,  0,  0,  0,  0, 20, 20,
     20, 30, 10,  0,  0, 10, 30, 20
  ];

  class Board {
    constructor() {
      this.board = new Array(64).fill(0);
      this.turn = 'w'; // 'w' or 'b'
      this.castling = { wK: true, wQ: true, bK: true, bQ: true };
      this.epSquare = -1; // -1 or 0..63
      this.halfMoves = 0;
      this.fullMoves = 1;
      this.capturedWhite = [];
      this.capturedBlack = [];
      this.moveHistory = [];
      
      // Virtual Outer Board Extension for Crazy Mode (10x10)
      this.outerBoard = {}; // key: "r,c" -> piece code
      this.crazyMovesLeft = {
        w: { superPiece: true, outerStep: true, doubleMove: true, revive: true, moveOpponent: true, captureFriendly: true, count: 3 },
        b: { superPiece: true, outerStep: true, doubleMove: true, revive: true, moveOpponent: true, captureFriendly: true, count: 3 }
      };

      this.resetToInitial();
    }

    resetToInitial() {
      this.loadFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    }

    loadFen(fen) {
      this.board = new Array(64).fill(0);
      this.outerBoard = {};
      this.capturedWhite = [];
      this.capturedBlack = [];
      this.moveHistory = [];

      const parts = fen.trim().split(/\s+/);
      const rows = parts[0].split('/');

      for (let r = 0; r < 8; r++) {
        let col = 0;
        for (let i = 0; i < rows[r].length; i++) {
          const char = rows[r][i];
          if (/\d/.test(char)) {
            col += parseInt(char, 10);
          } else {
            const sq = r * 8 + col;
            this.board[sq] = this.charToPiece(char);
            col++;
          }
        }
      }

      this.turn = parts[1] || 'w';
      this.castling = {
        wK: parts[2] ? parts[2].includes('K') : false,
        wQ: parts[2] ? parts[2].includes('Q') : false,
        bK: parts[2] ? parts[2].includes('k') : false,
        bQ: parts[2] ? parts[2].includes('q') : false
      };

      this.epSquare = parts[3] && parts[3] !== '-' ? this.algebraicToSq(parts[3]) : -1;
      this.halfMoves = parts[4] ? parseInt(parts[4], 10) : 0;
      this.fullMoves = parts[5] ? parseInt(parts[5], 10) : 1;

      // Reset crazy counters
      this.crazyMovesLeft = {
        w: { superPiece: true, outerStep: true, doubleMove: true, revive: true, moveOpponent: true, captureFriendly: true, count: 3 },
        b: { superPiece: true, outerStep: true, doubleMove: true, revive: true, moveOpponent: true, captureFriendly: true, count: 3 }
      };
    }

    toFen() {
      let fen = "";
      for (let r = 0; r < 8; r++) {
        let empty = 0;
        for (let c = 0; c < 8; c++) {
          const p = this.board[r * 8 + c];
          if (p === 0) {
            empty++;
          } else {
            if (empty > 0) {
              fen += empty;
              empty = 0;
            }
            fen += SYMBOLS[p];
          }
        }
        if (empty > 0) fen += empty;
        if (r < 7) fen += "/";
      }

      fen += ` ${this.turn} `;

      let cStr = "";
      if (this.castling.wK) cStr += "K";
      if (this.castling.wQ) cStr += "Q";
      if (this.castling.bK) cStr += "k";
      if (this.castling.bQ) cStr += "q";
      fen += cStr || "-";

      fen += ` ${this.epSquare !== -1 ? this.sqToAlgebraic(this.epSquare) : '-'} `;
      fen += `${this.halfMoves} ${this.fullMoves}`;

      return fen;
    }

    charToPiece(c) {
      switch (c) {
        case 'P': return PIECES.wP;
        case 'N': return PIECES.wN;
        case 'B': return PIECES.wB;
        case 'R': return PIECES.wR;
        case 'Q': return PIECES.wQ;
        case 'K': return PIECES.wK;
        case 'p': return PIECES.bP;
        case 'n': return PIECES.bN;
        case 'b': return PIECES.bB;
        case 'r': return PIECES.bR;
        case 'q': return PIECES.bQ;
        case 'k': return PIECES.bK;
        default: return 0;
      }
    }

    sqToAlgebraic(sq) {
      if (sq < 0 || sq > 63) return "-";
      const r = Math.floor(sq / 8);
      const c = sq % 8;
      return String.fromCharCode(97 + c) + (8 - r);
    }

    algebraicToSq(s) {
      if (!s || s.length < 2) return -1;
      const c = s.charCodeAt(0) - 97;
      const r = 8 - parseInt(s[1], 10);
      if (c < 0 || c > 7 || r < 0 || r > 7) return -1;
      return r * 8 + c;
    }

    isWhite(p) { return p >= 1 && p <= 6; }
    isBlack(p) { return p >= 7 && p <= 12; }
    getPieceColor(p) {
      if (this.isWhite(p)) return 'w';
      if (this.isBlack(p)) return 'b';
      return null;
    }

    // Helper: generate pseudo legal moves for square
    generateMoves(options = {}) {
      const moves = [];
      const isW = this.turn === 'w';
      const allowFriendlyCapture = options.allowFriendlyCapture || false;
      const superPieceSquare = options.superPieceSquare !== undefined ? options.superPieceSquare : -1;
      const allowOpponentPieces = options.allowOpponentPieces || false;

      for (let sq = 0; sq < 64; sq++) {
        const p = this.board[sq];
        if (p === 0) continue;

        const pColor = this.getPieceColor(p);
        if (!allowOpponentPieces && pColor !== this.turn) continue;
        if (allowOpponentPieces && pColor === this.turn) continue;

        const r = Math.floor(sq / 8);
        const c = sq % 8;
        const type = p <= 6 ? p : p - 6;

        let overrideType = type;
        if (sq === superPieceSquare) {
          overrideType = 5; // Act like Queen or Knight
        }

        // Pawns
        if (overrideType === 1) {
          const dir = pColor === 'w' ? -1 : 1;
          const startRow = pColor === 'w' ? 6 : 1;
          const targetR = r + dir;

          // Single push
          if (targetR >= 0 && targetR <= 7 && this.board[targetR * 8 + c] === 0) {
            this.addPawnMove(moves, sq, targetR * 8 + c, pColor);
            // Double push
            const doubleR = r + 2 * dir;
            if (r === startRow && this.board[doubleR * 8 + c] === 0) {
              moves.push({ from: sq, to: doubleR * 8 + c, piece: p, isDoublePush: true });
            }
          }

          // Normal & EP captures
          for (let dc of [-1, 1]) {
            const targetC = c + dc;
            if (targetC >= 0 && targetC <= 7 && targetR >= 0 && targetR <= 7) {
              const destSq = targetR * 8 + targetC;
              const targetP = this.board[destSq];
              if (targetP !== 0) {
                const targetColor = this.getPieceColor(targetP);
                if (targetColor !== pColor || allowFriendlyCapture) {
                  this.addPawnMove(moves, sq, destSq, pColor, targetP);
                }
              } else if (destSq === this.epSquare) {
                moves.push({ from: sq, to: destSq, piece: p, captured: pColor === 'w' ? PIECES.bP : PIECES.wP, isEp: true });
              }
            }
          }
        }

        // Knights or Superpiece Knight moves
        if (overrideType === 2 || sq === superPieceSquare) {
          const offsets = [-17, -15, -10, -6, 6, 10, 15, 17];
          for (let off of offsets) {
            const destSq = sq + off;
            if (destSq >= 0 && destSq < 64) {
              const dr = Math.abs(Math.floor(destSq / 8) - r);
              const dc = Math.abs((destSq % 8) - c);
              if (dr + dc === 3) {
                const targetP = this.board[destSq];
                if (targetP === 0 || this.getPieceColor(targetP) !== pColor || allowFriendlyCapture) {
                  moves.push({ from: sq, to: destSq, piece: p, captured: targetP });
                }
              }
            }
          }
        }

        // Bishops / Sliding Diagonals
        if (overrideType === 3 || overrideType === 5) {
          const dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
          this.addRayMoves(moves, sq, r, c, dirs, p, pColor, allowFriendlyCapture);
        }

        // Rooks / Sliding Straight
        if (overrideType === 4 || overrideType === 5) {
          const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
          this.addRayMoves(moves, sq, r, c, dirs, p, pColor, allowFriendlyCapture);
        }

        // King
        if (overrideType === 6) {
          const dirs = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
          for (let [dr, dc] of dirs) {
            const tr = r + dr;
            const tc = c + dc;
            if (tr >= 0 && tr <= 7 && tc >= 0 && tc <= 7) {
              const destSq = tr * 8 + tc;
              const targetP = this.board[destSq];
              if (targetP === 0 || this.getPieceColor(targetP) !== pColor || allowFriendlyCapture) {
                moves.push({ from: sq, to: destSq, piece: p, captured: targetP });
              }
            }
          }

          // Castling
          if (!allowFriendlyCapture && !allowOpponentPieces) {
            if (isW && sq === 60 && !this.isInCheck('w')) {
              if (this.castling.wK && this.board[61] === 0 && this.board[62] === 0 && !this.isSquareAttacked(61, 'b') && !this.isSquareAttacked(62, 'b')) {
                moves.push({ from: 60, to: 62, piece: p, isCastling: 'K' });
              }
              if (this.castling.wQ && this.board[59] === 0 && this.board[58] === 0 && this.board[57] === 0 && !this.isSquareAttacked(59, 'b') && !this.isSquareAttacked(58, 'b')) {
                moves.push({ from: 60, to: 58, piece: p, isCastling: 'Q' });
              }
            } else if (!isW && sq === 4 && !this.isInCheck('b')) {
              if (this.castling.bK && this.board[5] === 0 && this.board[6] === 0 && !this.isSquareAttacked(5, 'w') && !this.isSquareAttacked(6, 'w')) {
                moves.push({ from: 4, to: 6, piece: p, isCastling: 'k' });
              }
              if (this.castling.bQ && this.board[3] === 0 && this.board[2] === 0 && this.board[1] === 0 && !this.isSquareAttacked(3, 'w') && !this.isSquareAttacked(2, 'w')) {
                moves.push({ from: 4, to: 2, piece: p, isCastling: 'q' });
              }
            }
          }
        }
      }

      // Filter out illegal moves that leave King in check (unless in special crazy override)
      const legalMoves = [];
      for (let m of moves) {
        this.makeMove(m);
        if (!this.isInCheck(isW ? 'w' : 'b')) {
          legalMoves.push(m);
        }
        this.unmakeMove(m);
      }

      return legalMoves;
    }

    addPawnMove(moves, from, to, pColor, captured = 0) {
      const p = pColor === 'w' ? PIECES.wP : PIECES.bP;
      const toRow = Math.floor(to / 8);
      if ((pColor === 'w' && toRow === 0) || (pColor === 'b' && toRow === 7)) {
        // Promotions
        const promos = pColor === 'w' 
          ? [PIECES.wQ, PIECES.wR, PIECES.wB, PIECES.wN]
          : [PIECES.bQ, PIECES.bR, PIECES.bB, PIECES.bN];
        for (let promo of promos) {
          moves.push({ from, to, piece: p, captured, promo });
        }
      } else {
        moves.push({ from, to, piece: p, captured });
      }
    }

    addRayMoves(moves, sq, r, c, dirs, p, pColor, allowFriendlyCapture) {
      for (let [dr, dc] of dirs) {
        let tr = r + dr;
        let tc = c + dc;
        while (tr >= 0 && tr <= 7 && tc >= 0 && tc <= 7) {
          const destSq = tr * 8 + tc;
          const targetP = this.board[destSq];
          if (targetP === 0) {
            moves.push({ from: sq, to: destSq, piece: p });
          } else {
            if (this.getPieceColor(targetP) !== pColor || allowFriendlyCapture) {
              moves.push({ from: sq, to: destSq, piece: p, captured: targetP });
            }
            break;
          }
          tr += dr;
          tc += dc;
        }
      }
    }

    isSquareAttacked(sq, byColor) {
      const r = Math.floor(sq / 8);
      const c = sq % 8;

      // Pawns
      const pawnDir = byColor === 'w' ? 1 : -1;
      for (let dc of [-1, 1]) {
        const pr = r + pawnDir;
        const pc = c + dc;
        if (pr >= 0 && pr <= 7 && pc >= 0 && pc <= 7) {
          const p = this.board[pr * 8 + pc];
          if (p === (byColor === 'w' ? PIECES.wP : PIECES.bP)) return true;
        }
      }

      // Knights
      const kOffsets = [-17, -15, -10, -6, 6, 10, 15, 17];
      for (let off of kOffsets) {
        const dest = sq + off;
        if (dest >= 0 && dest < 64) {
          if (Math.abs(Math.floor(dest / 8) - r) + Math.abs((dest % 8) - c) === 3) {
            const p = this.board[dest];
            if (p === (byColor === 'w' ? PIECES.wN : PIECES.bN)) return true;
          }
        }
      }

      // Straight (Rook/Queen)
      const rDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (let [dr, dc] of rDirs) {
        let tr = r + dr;
        let tc = c + dc;
        while (tr >= 0 && tr <= 7 && tc >= 0 && tc <= 7) {
          const p = this.board[tr * 8 + tc];
          if (p !== 0) {
            if (this.getPieceColor(p) === byColor) {
              const type = p <= 6 ? p : p - 6;
              if (type === 4 || type === 5) return true;
            }
            break;
          }
          tr += dr;
          tc += dc;
        }
      }

      // Diagonal (Bishop/Queen)
      const bDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      for (let [dr, dc] of bDirs) {
        let tr = r + dr;
        let tc = c + dc;
        while (tr >= 0 && tr <= 7 && tc >= 0 && tc <= 7) {
          const p = this.board[tr * 8 + tc];
          if (p !== 0) {
            if (this.getPieceColor(p) === byColor) {
              const type = p <= 6 ? p : p - 6;
              if (type === 3 || type === 5) return true;
            }
            break;
          }
          tr += dr;
          tc += dc;
        }
      }

      // King
      const kDirs = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
      for (let [dr, dc] of kDirs) {
        const tr = r + dr;
        const tc = c + dc;
        if (tr >= 0 && tr <= 7 && tc >= 0 && tc <= 7) {
          const p = this.board[tr * 8 + tc];
          if (p === (byColor === 'w' ? PIECES.wK : PIECES.bK)) return true;
        }
      }

      return false;
    }

    isInCheck(color) {
      const kingPiece = color === 'w' ? PIECES.wK : PIECES.bK;
      const kingSq = this.board.indexOf(kingPiece);
      if (kingSq === -1) return false;
      return this.isSquareAttacked(kingSq, color === 'w' ? 'b' : 'w');
    }

    makeMove(m) {
      const savedState = {
        board: [...this.board],
        turn: this.turn,
        castling: { ...this.castling },
        epSquare: this.epSquare,
        halfMoves: this.halfMoves,
        fullMoves: this.fullMoves
      };

      this.board[m.from] = 0;

      if (m.promo) {
        this.board[m.to] = m.promo;
      } else {
        this.board[m.to] = m.piece;
      }

      // EP capture removal
      if (m.isEp) {
        const epRemoveSq = m.to + (this.turn === 'w' ? 8 : -8);
        this.board[epRemoveSq] = 0;
      }

      // Castling rook movement
      if (m.isCastling) {
        if (m.isCastling === 'K') { this.board[63] = 0; this.board[61] = PIECES.wR; }
        else if (m.isCastling === 'Q') { this.board[56] = 0; this.board[59] = PIECES.wR; }
        else if (m.isCastling === 'k') { this.board[7] = 0; this.board[5] = PIECES.bR; }
        else if (m.isCastling === 'q') { this.board[0] = 0; this.board[3] = PIECES.bR; }
      }

      // Track captured pieces
      if (m.captured) {
        if (this.isWhite(m.captured)) this.capturedWhite.push(m.captured);
        if (this.isBlack(m.captured)) this.capturedBlack.push(m.captured);
      }

      // Update Castling rights if Rook or King moved
      if (m.piece === PIECES.wK) { this.castling.wK = false; this.castling.wQ = false; }
      if (m.piece === PIECES.bK) { this.castling.bK = false; this.castling.bQ = false; }
      if (m.from === 56 || m.to === 56) this.castling.wQ = false;
      if (m.from === 63 || m.to === 63) this.castling.wK = false;
      if (m.from === 0 || m.to === 0) this.castling.bQ = false;
      if (m.from === 7 || m.to === 7) this.castling.bK = false;

      // Set or reset EP square
      if (m.isDoublePush) {
        this.epSquare = m.from + (this.turn === 'w' ? -8 : 8);
      } else {
        this.epSquare = -1;
      }

      if (this.turn === 'b') this.fullMoves++;
      this.turn = this.turn === 'w' ? 'b' : 'w';

      this.moveHistory.push({ move: m, savedState });
    }

    unmakeMove() {
      if (this.moveHistory.length === 0) return;
      const last = this.moveHistory.pop();
      const s = last.savedState;

      this.board = s.board;
      this.turn = s.turn;
      this.castling = s.castling;
      this.epSquare = s.epSquare;
      this.halfMoves = s.halfMoves;
      this.fullMoves = s.fullMoves;

      if (last.move.captured) {
        if (this.isWhite(last.move.captured)) this.capturedWhite.pop();
        if (this.isBlack(last.move.captured)) this.capturedBlack.pop();
      }
    }

    // Static evaluation function (Centipawns)
    evaluate() {
      let score = 0;
      for (let sq = 0; sq < 64; sq++) {
        const p = this.board[sq];
        if (p === 0) continue;

        const val = VALUE[p];
        const r = Math.floor(sq / 8);
        const c = sq % 8;

        let pstVal = 0;
        const type = p <= 6 ? p : p - 6;
        const isW = p <= 6;
        const tableIdx = isW ? (7 - r) * 8 + c : r * 8 + c;

        switch (type) {
          case 1: pstVal = pawnPST[tableIdx]; break;
          case 2: pstVal = knightPST[tableIdx]; break;
          case 3: pstVal = bishopPST[tableIdx]; break;
          case 4: pstVal = rookPST[tableIdx]; break;
          case 5: pstVal = queenPST[tableIdx]; break;
          case 6: pstVal = kingPST[tableIdx]; break;
        }

        const totalPVal = val + pstVal;
        score += isW ? totalPVal : -totalPVal;
      }

      return score;
    }

    // Minimax Search algorithm with Alpha-Beta Pruning
    searchBestMove(depth, levelNoise = 0) {
      const legalMoves = this.generateMoves();
      if (legalMoves.length === 0) return null;

      // Introduce small random factor for lower AI levels
      if (levelNoise > 0) {
        legalMoves.sort(() => Math.random() - 0.5);
      }

      let bestMove = legalMoves[0];
      let isW = this.turn === 'w';
      let bestEval = isW ? -Infinity : Infinity;

      for (let m of legalMoves) {
        this.makeMove(m);
        let evalVal = this.alphaBeta(depth - 1, -Infinity, Infinity, !isW);
        this.unmakeMove();

        // Apply noise scaling
        if (levelNoise > 0) {
          evalVal += (Math.random() - 0.5) * levelNoise;
        }

        if (isW) {
          if (evalVal > bestEval) {
            bestEval = evalVal;
            bestMove = m;
          }
        } else {
          if (evalVal < bestEval) {
            bestEval = evalVal;
            bestMove = m;
          }
        }
      }

      return { move: bestMove, score: bestEval };
    }

    alphaBeta(depth, alpha, beta, isMaximizing) {
      if (depth === 0) {
        return this.evaluate();
      }

      const moves = this.generateMoves();
      if (moves.length === 0) {
        if (this.isInCheck(this.turn)) {
          return isMaximizing ? -20000 - depth : 20000 + depth;
        }
        return 0; // Stalemate
      }

      if (isMaximizing) {
        let maxEval = -Infinity;
        for (let m of moves) {
          this.makeMove(m);
          let evalVal = this.alphaBeta(depth - 1, alpha, beta, false);
          this.unmakeMove();
          maxEval = Math.max(maxEval, evalVal);
          alpha = Math.max(alpha, evalVal);
          if (beta <= alpha) break;
        }
        return maxEval;
      } else {
        let minEval = Infinity;
        for (let m of moves) {
          this.makeMove(m);
          let evalVal = this.alphaBeta(depth - 1, alpha, beta, true);
          this.unmakeMove();
          minEval = Math.min(minEval, evalVal);
          beta = Math.min(beta, evalVal);
          if (beta <= alpha) break;
        }
        return minEval;
      }
    }
  }

  return {
    Board: Board,
    PIECES: PIECES,
    SYMBOLS: SYMBOLS,
    VALUE: VALUE
  };
})();
