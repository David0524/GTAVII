/**
 * A schoolroom wall map of the forty-eight states, drawn on a canvas: tinted states, a graticule, the wire circuits' main offices as dots, a varnish gone
 * yellow and a wooden roller top and bottom. Outlines: U.S. Census Bureau cartographic boundaries (public domain) by way of the us-atlas package (ISC),
 * simplified; Albers projection, 975 x 610.
 */
const STATES = [
  'huaoj5akjibvjqc8jmcijrd1idd6iidiigdmi8dki5dei4dmhydlhucnhwaq|41bb45bb44aw48at4aak4jae4d9w4g974t974w8p6n907d946vco5sci3ybg|ej9vfa9vgs9sgt9xgoa4h0a3h1a7gtaigvangrargmaxggbjgcbogdc1evc3evbrembpenal|0x4g2s4z2b6u4d9w4jae4aak4',
  '8at44aw45bb41bb2rb62pam2eaa2aa92aa21y9x1t9p1d9k1a9g1e94168p0z88147y0v7m0x79127i10750t730r6r0k6d0o5t0i5h0v4t|7p6l996sa16vaz6xay7kau9hac9f8r9a7d94|o754oz4yp25dol5ioa5s|nh6tnn6pnm6snl6xnr76nx7bo07inp7l|m2gsm8gmmdgo jrd1jud7',
  'lad3led8ldcylocylvdim3dwmeeamfeimsf4mvfemwfzmsgamfgem9g2m0fzltfnlmfhlaf3lfetl6etl8edl3e1kqdukkdnk7djjudxjndwjmdqjcdkixdiigdmiidiidd6|j5akjtahkfaekcamklapksb0lfbilibrluc3lrcalpcmlmcslocyldcyled8lad3jud7jrd1jmcijqc8jibv|4r',
  '2u4r2k54105i135d1q5h1x5f225l285t2o5x2o5p3c5s3f5z3a633v683y69456l446y477144744a6v5u5i5l455b4e464i3z4d3t4w34|g07dg576g86wg66pgh6kgk68gb5zhm5whm61hs6ehx7whv80hz8ahq8thr8whr93hk96hk9dhc9ah99gh299h292gm8pgp8agf89ge82g27s|hs6e',
  'i46cj268j269j97wja84iz87j08ait8hiq8pil8lii8qid8pi78vhz8rhr8whq8thz8ahv80hx7w|dn5ff95eg05dg45vgb5zgk68gh6kg66pg86wg576g07dfv78f579dy7adt6idn62dk5wdn5o|ay7kcx7ne67nec7qea7yei87ej9kdl9kc19jau9h|h99ghc9ahk9dhk96hr93hr8whz8ri',
  '78vid8pii8qil8liq8pit8hj08aiz87ja84j97wjf7vjk82k184k780kd87ke8ekl8nkr8pkf91k99ak09fjk9hio9jhx9mht9qh59rh89p|evc3gdc1gfcdgjcgg8czg7dbh7d9h6dhhddrh7dvhfe3hee9hkeahmeih8ebh1ehgwebgpejgeedg8e4g3e2fve9fee4f1e6f3dyf2dmf5d8evcq',
  '|pa46p541or2up02eoy2boz1vp61cpc1gpn1apu1eq328q928qa2fqg2gql2nqe2yq03apv32pu3fpi3npd3u|lq75nh6tnp7lo07inz7snr7wno7xni7jnb7ene70n972n87hng7wn77umz7mn07imy7fmm78md71m876m275ls7h|o74ook4lp34hp94bpe4ep94mpm4ypv4xpk53pi4zpd56p',
  'b53pa52p54woz4yo754|i46cib60ib5ii454i44vi74oi74gig44ig4cik49ij42iq3yim3uir3pj33ujd3wjh43ji4ija4xjf50jl4rjq4ojv4sk25bk15kjw5jjv5rjo66j269j268 g93fgp38h72thc2sh334hg36hl3dhw3di437im33im3aiz37j03dja3kiq3nif3jhq3whk49hf43hg3',
  'whb3rge3k|db1ze71ze71qec1seg25f026fn2ffq2jg12eg22hgc2ggk2jg62qfj3bfk3dfg3efg3sfb3vf843fb46f94mfo4vfw52g05df95edn5fdn4adg43dl3wdi3fdh2udd2hdd26|gdc1gcboggbjgmaxgrarhuaohwaqhucnhydlhodmhddrh6dhh7d9g7dbg8czgjcggfcd|dy7af579',
  'fv78g07dg27sge82gf89gp8agm8ph292h299h99gh89ph59rh49rh39sh0a3goa4gt9xgs9sfa9vej9vej9kei87ea7yec7qe67n|5i136h1a7d1g8f1l9g1qah1uab3qa94c9f498a44763y744a71446y476l446945683y633v5z3a5s3f5p3c5x2o5t2o5l285f225h1x5d1q|a55lb85ocp',
  '5qcy5wd85udn62dt6idy7ae67ncx7nay7kaz6xa16v|2s4z455b5i5l4w8p4t974g974d9w2b6u|om33or2up541pa46p94bp34hok4loi4joh42oj3poi3koo3e|nl6unm6snn6pnx6fnm65nm5ynr5oo65to560o561o365o766o96lo175nl6u|7d948r9aac9fac9rab9ra3cl87cf88ck7c',
  'cg7bcq6vco|lc5klo56lj4wls4sm84smh4pmr4hmn42ms3xn43gnu3any3qo045o346o74oo754oa5sor5oov5kp05mom5xo863o560o65tnr5onm5mnd5cm85lld5q|l09alo97mk92nv8snv8znj99nz95o29bnw9knf9jnq9nnm9wnv9unsa1nga5n6ahn5aomvaqm6a8lmablga5kta7kfae',
  'jtahjtabk1a3k6a2ki9qkv9m|ah1ub81wcd1ydb1zdd26dd2hdh2udi3fdl3wcs3vbg3tab3q|j269jo66k66bki67ks5xl05tl56nl27bky7hkq7lko7vkl7ski85kd87k780k184jk82jf7vj97w|ac9fau9hc19jdl9kej9kej9venalembpe8bhdvbjdoboddbid8bnczbhcmbdckbfc6b8b',
  'xb7bsb2bu9uac9r|1z1y2828272f2e2j2q2j2v2n342m3v2n4r2u4w344d3t4i3z4e46455b2s4z0x4g0x3w193d1l2k1t1z|l05tlc5kld5qm85lnd5cnm5mnr5onm5ynm65nx6fnn6pnh6tlq75l978l56n|p25doz4yp54wpa52p751p85b|kfaekta7lga5lmabm6a8mvaqmoawmmb8m9bnm',
  '0bsm1bvluc3librlfbiksb0klapkcam|a94cab3qbg3tcs3vdl3wdg43dn4adn5fdn5odk5wdn62d85ucy5wcp5qb85oa55l|h0a3h39sh49rh59rht9qhx9mio9jjk9hk09fl09akv9mki9qk6a2k1a3jtabjtahj5akhuaogrargvangtaih1a7|ac9rbu9ubsb2bxb7c6b8ckbfcmbdczbhd8',
  'bnddbidobodvbje8bhembpevbrevc3evcqf5d8f2dmf3dyf1e6eiedeke5eee7egefe6eqdoezdcf8d9f7d1fod0g0d3ggd6gjckggc2g8bwfubwfjbofcbgf1b9eiaue2a6e19xei9de796e094do8zdc8sd788ck87cfa3clab9r|5i5l6v5u6s6g7p6l7d946n904w8p|nu3aom33oo3eoi3k',
  'oj3poh42oi4jok4lo74oo346o045ny3q|nr7wnz7snu80nt8dnp8d kr8pku8vl58ull8lls7vly7ym27nm57pmb7emb77ml7dmm78my7fn07imz7mmx7rni7znl8hni8mnr8knv8smk92lo97l09ak09fk99akf91|2j0l2q0m2o0r 54104r2k4r2u3v2n342m2v2n2q2j2e2j272f28281z1y',
  '1s1t1v1f1u0n1y0k250r2i0x2p132k1g2o1g2q162u122u0l2s0e3w0p|kd87ki85kl7sko7vkq7lky7hl27bl56nl978lq75ls7hm275m876md71mm78ml7dmb77mb7em57pm27nly7yls7vll8ll58uku8vkr8pkl8nke8e|fk3dg037g93fge3khb3rhg3whf43hk49hh4dhg4mhu44hn4lhn',
  '4uhj5fhm5wgb5zg45vg05dfw52fo4vf94mfb46f843fb3vfg3sfg3e|a94ca55la16v996s7p6l6s6g6v5u744a763y8a449f49',
].join('').split('|').map((s) => s.split(' ').map((r) => Array.from({ length: r.length / 4 }, (_, i): [number, number] => [parseInt(r.slice(i * 4, i * 4 + 2), 36), parseInt(r.slice(i * 4 + 2, i * 4 + 4), 36)])));
/** the relay offices of the telegraph network, with the lines between them (own reading: the big rail and wire towns) */
const HUBS: [string, number, number][] = [['NEW YORK', 870, 216], ['BOSTON', 909, 167], ['PHILADELPHIA', 854, 237], ['ATLANTA', 715, 405], ['CHICAGO', 638, 226], ['ST. LOUIS', 600, 304], ['KANSAS CITY', 523, 296], ['DALLAS', 483, 440], ['MINNEAPOLIS', 542, 161], ['DENVER', 343, 274], ['NEW ORLEANS', 614, 501], ['CINCINNATI', 698, 284], ['SAN FRANCISCO', 35, 262], ['LOS ANGELES', 87, 363], ['SEATTLE', 98, 46], ['PORTLAND', 79, 90], ['DETROIT', 713, 207], ['MIAMI', 823, 573], ['WASHINGTON', 827, 267]];
const LINES = [[0, 1], [0, 2], [2, 18], [0, 16], [16, 4], [0, 4], [4, 8], [4, 5], [5, 6], [6, 9], [9, 12], [12, 13], [12, 15], [15, 14], [8, 14], [5, 11], [11, 18], [18, 3], [3, 10], [3, 17], [10, 7], [7, 6], [7, 13]];
const TINT = ['#d9b98c', '#c9c48e', '#d8a48c', '#b9c4a0', '#dccb92', '#c8aebc'];

export function drawUsMap(g: CanvasRenderingContext2D, W: number, H: number, title: string, foot: string, rnd: () => number) {
  g.fillStyle = '#a9bfc0'; g.fillRect(0, 0, W, H); const m = H * 0.045, top = H * 0.15, s = Math.min((W - 4 * m) / 975, (H - top - 3.4 * m) / 610), ox = (W - 975 * s) / 2, oy = top + m * 0.4, X = (x: number) => ox + x * s, Y = (y: number) => oy + y * s;
  g.strokeStyle = 'rgba(70,100,110,0.35)'; g.lineWidth = H * 0.0015; for (let i = -3; i < 16; i++) { g.beginPath(); g.moveTo(X(-60 + i * 80), H); g.quadraticCurveTo(X(120 + i * 60), H * 0.5, X(230 + i * 42), 0); g.stroke(); } for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, Y(i * 85 - 60)); g.quadraticCurveTo(W / 2, Y(i * 85 + 40), W, Y(i * 85 - 60)); g.stroke(); }
  const path = (rs: [number, number][][]) => { g.beginPath(); for (const r of rs) { r.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.closePath(); } };
  g.lineJoin = 'round'; g.strokeStyle = 'rgba(80,110,120,0.4)'; g.lineWidth = H * 0.016; for (const r of STATES) { path(r); g.stroke(); }   // the shore's tint
  STATES.forEach((r, i) => { path(r); g.fillStyle = TINT[(i * 5 + (i >> 2)) % 6]; g.fill(); }); g.strokeStyle = '#6a5038'; g.lineWidth = H * 0.0028; for (const r of STATES) { path(r); g.stroke(); }
  g.strokeStyle = '#a02a1c'; g.lineWidth = H * 0.0032; for (const [a, b] of LINES) { g.beginPath(); g.moveTo(X(HUBS[a][1]), Y(HUBS[a][2])); g.lineTo(X(HUBS[b][1]), Y(HUBS[b][2])); g.stroke(); }
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `bold ${Math.max(5, H * 0.017)}px Helvetica, Arial, sans-serif`; for (const [n, x, y] of HUBS) { g.fillStyle = '#a02a1c'; g.beginPath(); g.arc(X(x), Y(y), H * 0.0065, 0, 7); g.fill(); g.fillStyle = '#2a2018'; const w = g.measureText(n).width; g.fillText(n, Math.min(X(x) + H * 0.012, W - m * 1.6 - w), Y(y) - H * 0.012); }
  g.fillStyle = '#e2d3a6'; g.fillRect(0, 0, W, top * 0.86); g.fillStyle = '#4a2c18'; g.textAlign = 'center'; const fit = (t: string, px: number, y: number, f: string) => { g.font = `${f} ${px}px Georgia, "Times New Roman", serif`; const w = g.measureText(t).width; if (w > W * 0.88) g.font = `${f} ${px * W * 0.88 / w}px Georgia, "Times New Roman", serif`; g.fillText(t, W / 2, y); };
  fit(title, H * 0.062, top * 0.36, 'bold'); fit(foot, H * 0.026, top * 0.68, 'italic');
  g.strokeStyle = '#4a2c18'; g.lineWidth = H * 0.004; g.strokeRect(m, top * 0.86, W - 2 * m, H - top * 0.86 - m); g.lineWidth = H * 0.0015; g.strokeRect(m * 0.75, top * 0.86 - m * 0.2, W - 1.5 * m, H - top * 0.86 - m * 0.55);
  g.fillStyle = 'rgba(150,104,40,0.17)'; g.fillRect(0, 0, W, H); for (let q = 0; q < 70; q++) { g.fillStyle = `rgba(90,60,20,${rnd() * 0.05})`; g.fillRect(rnd() * W, rnd() * H, rnd() * W * 0.25, rnd() * H * 0.2); }
  for (let q = 1; q < 4; q++) { const x = W * q / 4 + (rnd() - 0.5) * 6; g.fillStyle = 'rgba(60,40,16,0.13)'; g.fillRect(x, 0, 1.6, H); g.fillStyle = 'rgba(255,240,205,0.12)'; g.fillRect(x + 1.6, 0, 1.6, H); }   // the folds of its linen
}
