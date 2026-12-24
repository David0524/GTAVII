/** The front page with the news the player made (lab ?madenews=1).  npx tsx tools/ui/newsShot.ts --port 5231 --out shots/audit/news */
import { capture } from './shots';
await capture([{ name: 'paper_madenews', q: 'screen=paper&madenews=1', sizes: ['hd', 'phone'], wait: 1500 }]);
process.exit(0);
