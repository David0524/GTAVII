// the same moment for A and B: the game's clock stands still, pictures go on being drawn
(() => { const P = performance; if (!P.__real) { P.__real = P.now.bind(P); } const t = P.__real(); P.now = () => t; return 'frozen'; })()
