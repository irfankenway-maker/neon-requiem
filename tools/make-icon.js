// Writes the icon SVGs. The mark is Vesper, the first hero's ship, over a neon horizon.
const fs = require('fs'), out = process.argv[2];
const S = 158, cx = 256, cy = 252;
const pt = (x, y, s = S) => `${(cx + y * s).toFixed(1)} ${(cy - x * s).toFixed(1)}`;
const poly = (a, s) => 'M' + [...a, ...a.slice(1, -1).reverse().map(([x, y]) => [x, -y])].map(p => pt(p[0], p[1], s)).join('L') + 'Z';
const hull = poly([[1, 0], [-.3, .6], [-.85, .92], [-.5, 0]]), core = poly([[.5, 0], [-.17, .27], [-.24, 0]]);
const H = 372; let grid = '';
for (let i = -9; i <= 9; i++) grid += `M${256 + i * 26} ${H}L${256 + i * 150} 512`;
for (const y of [386, 408, 442, 490]) grid += `M0 ${y}H512`;
const art = small => `
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0624"/><stop offset=".72" stop-color="#2a0b4e"/><stop offset=".73" stop-color="#0b0420"/><stop offset="1" stop-color="#12052c"/></linearGradient>
<linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc84d"/><stop offset=".45" stop-color="#ff5a6e"/><stop offset="1" stop-color="#ff2e88"/></linearGradient>
<linearGradient id="hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d5f7d"/><stop offset="1" stop-color="#07122f"/></linearGradient>
<filter id="b1" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="20"/></filter>
<filter id="b2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
<clipPath id="sky"><path d="M0 0H512V${H}H0Z"/></clipPath>
</defs>
<path d="M0 0H512V512H0Z" fill="url(#bg)"/>
<g clip-path="url(#sky)"><circle cx="256" cy="262" r="176" fill="#ff2e88" opacity=".55" filter="url(#b1)"/><circle cx="256" cy="262" r="160" fill="url(#sun)"/></g>
${small ? '' : `<path d="${grid}" stroke="#ff2e88" stroke-width="2.5" fill="none" opacity=".6"/>`}
<path d="M0 ${H}H512" stroke="#ff2e88" stroke-width="16" opacity=".8" filter="url(#b2)"/><path d="M0 ${H}H512" stroke="#ffd3e6" stroke-width="4"/>
<path d="${hull}" fill="#05040c" stroke="#05040c" stroke-width="44" stroke-linejoin="round" opacity=".62" filter="url(#b2)"/>
<path d="${hull}" fill="none" stroke="#3df5ff" stroke-width="30" stroke-linejoin="round" filter="url(#b2)"/>
<path d="${hull}" fill="url(#hull)" stroke="#3df5ff" stroke-width="${small ? 30 : 17}" stroke-linejoin="round"/>
${small ? '' : `<path d="${hull}" fill="none" stroke="#e9feff" stroke-width="6" stroke-linejoin="round"/>`}
<path d="${core}" fill="#3df5ff" filter="url(#b2)"/><path d="${core}" fill="#f2ffff" stroke="#f2ffff" stroke-width="5" stroke-linejoin="round"/>`;
const svg = (body, r) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${r ? `<clipPath id="r"><rect width="512" height="512" rx="${r}"/></clipPath><g clip-path="url(#r)">${body}</g>` : body}</svg>`;
fs.writeFileSync(out + '/icon.svg', svg(art(false), 112));
fs.writeFileSync(out + '/full.svg', svg(art(false), 0));
fs.writeFileSync(out + '/favicon.svg', svg(art(true), 96));
const page = (f, n) => `<!doctype html><style>*{margin:0}html,body{background:transparent;overflow:hidden}img{display:block;width:${n}px;height:${n}px}</style><img src="${f}">`;
for (const f of ['icon', 'full', 'favicon']) fs.writeFileSync(`${out}/${f}.html`, page(f + '.svg', 1024));
fs.writeFileSync(out + '/sheet.html', `<!doctype html><body style="margin:0;background:#667;display:flex;gap:24px;align-items:center;padding:24px;height:470px"><img src="icon.svg" width="420"><img src="full.svg" width="190" style="border-radius:50%"><img src="icon.svg" width="96"><img src="icon.svg" width="48"><img src="favicon.svg" width="32"><img src="favicon.svg" width="16">`);
