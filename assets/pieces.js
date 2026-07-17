/**
 * SVG Vector Graphics Renderer for Chess Pieces
 * Pure SVG vectors embedded directly into the app for zero external asset dependencies!
 */

window.PiecesSVG = (function() {
  const SVGS = {
    // White Pieces
    wP: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M 22.5,9 C 23.88,9 25,10.12 25,11.5 C 25,12.88 23.88,14 22.5,14 C 21.12,14 20,12.88 20,11.5 C 20,10.12 21.12,9 22.5,9 z M 24,15 L 21,15 L 21,18 L 18,18 L 18,20 L 21,20 L 21,27 L 17,27 L 17,30 L 28,30 L 28,27 L 24,27 L 24,20 L 27,20 L 27,18 L 24,18 L 24,15 z M 14,32 L 31,32 L 31,36 L 14,36 L 14,32 z" fill="#ffffff" stroke="#000000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    
    wN: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M 22,10 C 18,10 14,12 14,17 C 14,20 16,21 16,21 C 13,22 10,25 10,29 C 10,33 13,36 17,36 L 28,36 C 32,36 35,33 35,29 C 35,22 30,17 30,17 C 30,13 26,10 22,10 z M 22,13 C 24,13 26,14.5 27,16.5 C 25,16 23,16.5 22,17.5 C 21,16.5 19,16 17,16.5 C 18,14.5 20,13 22,13 z" fill="#ffffff" stroke="#000000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,

    wB: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M 9,36 C 12.39,25.03 22.5,9 22.5,9 C 22.5,9 32.61,25.03 36,36 L 9,36 z M 22.5,15 A 2,2 0 1,1 22.5,11 A 2,2 0 1,1 22.5,15 z" fill="#ffffff" stroke="#000000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="22.5" cy="13" r="2" fill="#000"/></svg>`,

    wR: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M 9,36 L 36,36 L 36,31 L 33,31 L 33,20 L 36,20 L 36,10 L 31,10 L 31,14 L 26,14 L 26,10 L 19,10 L 19,14 L 14,14 L 14,10 L 9,10 L 9,20 L 12,20 L 12,31 L 9,31 L 9,36 z" fill="#ffffff" stroke="#000000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,

    wQ: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M 9,26 C 17.5,24.5 30,28 36,26 L 38,14 L 31,19 L 22.5,10 L 14,19 L 7,14 L 9,26 z M 9,36 L 36,36 L 36,31 L 9,31 L 9,36 z" fill="#ffffff" stroke="#000000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="12" r="2" fill="#fff" stroke="#000"/><circle cx="14" cy="17" r="2" fill="#fff" stroke="#000"/><circle cx="22.5" cy="8" r="2" fill="#fff" stroke="#000"/><circle cx="31" cy="17" r="2" fill="#fff" stroke="#000"/><circle cx="39" cy="12" r="2" fill="#fff" stroke="#000"/></svg>`,

    wK: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M 22.5,11.63 L 22.5,6 M 20,8 L 25,8 M 22.5,25 C 22.5,25 27,17.5 34,17.5 C 34,26.5 31,31 22.5,31 C 14,31 11,26.5 11,17.5 C 18,17.5 22.5,25 22.5,25 z M 11.5,37 C 18,35.5 27,35.5 33.5,37 L 33.5,40 C 27,38.5 18,38.5 11.5,40 L 11.5,37 z" fill="#ffffff" stroke="#000000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,

    // Black Pieces
    bP: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M 22.5,9 C 23.88,9 25,10.12 25,11.5 C 25,12.88 23.88,14 22.5,14 C 21.12,14 20,12.88 20,11.5 C 20,10.12 21.12,9 22.5,9 z M 24,15 L 21,15 L 21,18 L 18,18 L 18,20 L 21,20 L 21,27 L 17,27 L 17,30 L 28,30 L 28,27 L 24,27 L 24,20 L 27,20 L 27,18 L 24,18 L 24,15 z M 14,32 L 31,32 L 31,36 L 14,36 L 14,32 z" fill="#333333" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,

    bN: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M 22,10 C 18,10 14,12 14,17 C 14,20 16,21 16,21 C 13,22 10,25 10,29 C 10,33 13,36 17,36 L 28,36 C 32,36 35,33 35,29 C 35,22 30,17 30,17 C 30,13 26,10 22,10 z M 22,13 C 24,13 26,14.5 27,16.5 C 25,16 23,16.5 22,17.5 C 21,16.5 19,16 17,16.5 C 18,14.5 20,13 22,13 z" fill="#333333" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,

    bB: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M 9,36 C 12.39,25.03 22.5,9 22.5,9 C 22.5,9 32.61,25.03 36,36 L 9,36 z M 22.5,15 A 2,2 0 1,1 22.5,11 A 2,2 0 1,1 22.5,15 z" fill="#333333" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="22.5" cy="13" r="2" fill="#fff"/></svg>`,

    bR: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M 9,36 L 36,36 L 36,31 L 33,31 L 33,20 L 36,20 L 36,10 L 31,10 L 31,14 L 26,14 L 26,10 L 19,10 L 19,14 L 14,14 L 14,10 L 9,10 L 9,20 L 12,20 L 12,31 L 9,31 L 9,36 z" fill="#333333" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,

    bQ: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M 9,26 C 17.5,24.5 30,28 36,26 L 38,14 L 31,19 L 22.5,10 L 14,19 L 7,14 L 9,26 z M 9,36 L 36,36 L 36,31 L 9,31 L 9,36 z" fill="#333333" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="12" r="2" fill="#333" stroke="#fff"/><circle cx="14" cy="17" r="2" fill="#333" stroke="#fff"/><circle cx="22.5" cy="8" r="2" fill="#333" stroke="#fff"/><circle cx="31" cy="17" r="2" fill="#333" stroke="#fff"/><circle cx="39" cy="12" r="2" fill="#333" stroke="#fff"/></svg>`,

    bK: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M 22.5,11.63 L 22.5,6 M 20,8 L 25,8 M 22.5,25 C 22.5,25 27,17.5 34,17.5 C 34,26.5 31,31 22.5,31 C 14,31 11,26.5 11,17.5 C 18,17.5 22.5,25 22.5,25 z M 11.5,37 C 18,35.5 27,35.5 33.5,37 L 33.5,40 C 27,38.5 18,38.5 11.5,40 L 11.5,37 z" fill="#333333" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  };

  return {
    getSVG: function(pieceCode) {
      if (typeof pieceCode === 'number') {
        pieceCode = window.ChessEngine ? window.ChessEngine.SYMBOLS[pieceCode] : null;
        if (!pieceCode) return '';
        // Map symbol to wP/bP notation
        const isUpper = pieceCode === pieceCode.toUpperCase();
        pieceCode = (isUpper ? 'w' : 'b') + pieceCode.toUpperCase();
      }
      return SVGS[pieceCode] || '';
    }
  };
})();
