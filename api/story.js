// Gera a arte de story (1080x1920, JPEG) de uma oferta do site: /api/story?n=123
let satori, sharp;
async function libs() { if (!satori) { satori = (await import('satori')).default; sharp = (await import('sharp')).default; } }

const SITE = 'https://www.gauchinhodapromo.com.br';
const W = 1080, H = 1920;
const FRASES = [
  'Bah, esse preço tá bom, tchê!',
  'Barbaridade, que preço!',
  'Bah, tá uma barbada, tchê!',
  'Aproveita antes que acabe, tchê!',
  'Tri barato, tchê!',
];

let fontesCache = null;
async function fonte(familia, peso) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${familia}:wght@${peso}`)).text();
  const url = (css.match(/src: url\((.+?)\)/) || [])[1];
  if (!url) throw new Error('fonte não encontrada: ' + familia);
  return Buffer.from(await (await fetch(url)).arrayBuffer());
}
async function fontes() {
  if (!fontesCache) {
    const [anton, pop, pop5] = await Promise.all([fonte('Anton', 400), fonte('Poppins', 700), fonte('Poppins', 500)]);
    fontesCache = [
      { name: 'Anton', data: anton, weight: 400, style: 'normal' },
      { name: 'Pop', data: pop, weight: 700, style: 'normal' },
      { name: 'Pop', data: pop5, weight: 500, style: 'normal' },
    ];
  }
  return fontesCache;
}

let gauchoCache = null;
async function imagem(url, w, h, fundo) {
  const buf = Buffer.from(await (await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })).arrayBuffer());
  const opts = fundo ? { fit: 'contain', background: fundo } : { fit: 'inside' };
  const png = await sharp(buf).resize(w, h, opts).png().toBuffer();
  return 'data:image/png;base64,' + png.toString('base64');
}

const brl = v => {
  const n = Number(v) || 0;
  const s = n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return 'R$ ' + (s.endsWith(',00') ? s.slice(0, -3) : s);
};
const h = (type, style, ...children) => ({ type, props: { style, children: children.length === 1 ? children[0] : children } });
const img = (src, style) => ({ type: 'img', props: { src, style } });

export function montarArte(p, n, foto, gaucho) {
    const de = Number(p.de) || 0, por = Number(p.por) || 0;
    const off = de > por ? Math.round((1 - por / de) * 100) : 0;
    let nome = String(p.nome || '').replace(/\s+/g, ' ').trim();
    if (nome.length > 70) nome = nome.slice(0, 68).replace(/\s+\S*$/, '') + '…';
    const loja = p.loja === 'sh' ? { t: 'Shopee', bg: '#ee4d2d', c: '#ffffff' } : { t: 'Mercado Livre', bg: '#ffe600', c: '#2d3277' };
    const frase = FRASES[n % FRASES.length];
    const obs = String(p.obs || '').split(' · ')[0];

    return h('div', {
      width: W, height: H, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative',
      backgroundImage: 'radial-gradient(circle at 50% 60%, #1d7a45 0%, #0f4d2b 50%, #082a18 100%)', fontFamily: 'Pop',
    },
      // topo
      h('div', { display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 150 },
        h('div', { display: 'flex', fontFamily: 'Anton', fontSize: 92, color: '#ffffff', textShadow: '0 7px 0 #8b1510' },
          'OLHA ESSE ', h('span', { color: '#ffcd00', marginLeft: 22 }, 'PREÇO!')),
        h('div', { display: 'flex', marginTop: 14, alignItems: 'center' },
          h('div', { display: 'flex', fontSize: 38, fontWeight: 700, padding: '10px 34px', borderRadius: 999, background: loja.bg, color: loja.c }, loja.t),
          h('div', { display: 'flex', marginLeft: 16, fontSize: 34, fontWeight: 700, padding: '12px 30px', borderRadius: 999, background: '#ffffff', color: '#007a33', border: '4px solid #ffcd00' },
            'JÁ TÁ NO SITE · Nº ' + n))),
      // cartão
      h('div', {
        display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', marginTop: 44, width: 900, padding: '34px 36px 30px',
        background: '#fffdf6', borderRadius: 52, border: '8px solid #ffcd00', boxShadow: '0 18px 0 #b89a1c',
      },
        img(foto, { width: 470, height: 470, borderRadius: 28 }),
        off > 0 ? h('div', {
          display: 'flex', position: 'absolute', right: 28, top: 30, background: '#da291c', color: '#fff', fontFamily: 'Anton', fontSize: 64,
          padding: '6px 24px', borderRadius: 24, transform: 'rotate(6deg)', boxShadow: '0 7px 0 #9e1c12',
        }, `-${off}%`) : h('div', { display: 'flex' }, ''),
        h('div', { display: 'flex', textAlign: 'center', justifyContent: 'center', marginTop: 22, fontFamily: 'Anton', fontSize: 46, lineHeight: 1.12, color: '#0a3a22' }, nome),
        h('div', {
          display: 'flex', marginTop: 22, fontFamily: 'Anton', fontSize: 120, color: '#ffffff', background: '#007a33',
          padding: '0 44px', borderRadius: 30, boxShadow: '0 10px 0 #00451c', lineHeight: 1.2,
        }, brl(por)),
        de > por ? h('div', { display: 'flex', marginTop: 18, fontSize: 36, color: '#7a6a3a', fontWeight: 500 },
          'de ', h('span', { textDecoration: 'line-through', color: '#a33', marginLeft: 10 }, brl(de)), obs ? h('span', { marginLeft: 16 }, '· ' + obs) : '') : h('div', { display: 'flex' }, '')),
      // gauchinho + balão
      h('div', { display: 'flex', width: 1000, marginTop: 40, alignItems: 'center' },
        img(gaucho, { width: 300, height: 460, objectFit: 'contain' }),
        h('div', { display: 'flex', flexDirection: 'column', marginLeft: 26, alignItems: 'flex-start' },
          h('div', {
            display: 'flex', width: 640, background: '#ffffff', color: '#0a3a22', fontFamily: 'Anton', fontSize: 58, lineHeight: 1.12,
            padding: '24px 34px', borderRadius: 40, border: '6px solid #0a3a22', boxShadow: '0 10px 0 rgba(0,0,0,.35)',
          }, frase),
          h('div', { display: 'flex', marginTop: 30, marginLeft: 10, alignItems: 'center' },
            h('div', { display: 'flex', fontFamily: 'Anton', fontSize: 74, color: '#ffffff', textShadow: '0 6px 0 #8b1510' },
              'RESPONDE ', h('span', { color: '#ffcd00', marginLeft: 18 }, '"QUERO"')),
            img('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2NCIgaGVpZ2h0PSI4MCIgdmlld0JveD0iMCAwIDY0IDgwIj48cGF0aCBkPSJNMzIgMiBMNjIgNDAgTDQ0IDQwIEw0NCA3OCBMMjAgNzggTDIwIDQwIEwyIDQwIFoiIGZpbGw9IiNmZmNkMDAiIHN0cm9rZT0iIzhiMTUxMCIgc3Ryb2tlLXdpZHRoPSI0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIi8+PC9zdmc+', { width: 56, height: 70, marginLeft: 22, transform: 'rotate(180deg)' })),
          h('div', { display: 'flex', marginTop: 14, marginLeft: 10, fontSize: 36, fontWeight: 700, color: '#0a3a22', background: '#ffcd00', padding: '10px 26px', borderRadius: 22 }, 'que eu te mando o link no direct!'),
          h('div', { display: 'flex', marginTop: 12, marginLeft: 14, fontSize: 30, fontWeight: 600, color: '#ffffff' }, 'ou pega no site: link na bio'))),
      h('div', { display: 'flex', position: 'absolute', bottom: 24, left: 0, right: 0, justifyContent: 'center', fontSize: 24, color: '#d8efe0', fontWeight: 500 }, 'Preço pode mudar a qualquer momento. @gauchinhodapromo'),
    );

}

export default async function handler(req, res) {
  try {
    await libs();
    const n = Number(req.query.n);
    const j = await (await fetch(`${SITE}/ofertas.json?n=${Date.now()}`)).json();
    const p = (j.produtos || []).find(x => Number(x.n) === n);
    if (!p) { res.status(404).send('oferta não encontrada'); return; }
    if (p.loja === 'amz') { res.status(400).send('ofertas da Amazon não viram story'); return; }

    const [fs, foto] = await Promise.all([fontes(), imagem(p.foto, 700, 700, '#ffffff')]);
    if (!gauchoCache) gauchoCache = await imagem(`${SITE}/gauchinho-corpo.webp`, 480, 720);

    const arte = montarArte(p, n, foto, gauchoCache);
    const svg = await satori(arte, { width: W, height: H, fonts: fs });
    const jpg = await sharp(Buffer.from(svg)).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, s-maxage=900, max-age=300');
    res.status(200).send(jpg);
  } catch (e) {
    res.status(500).send('erro: ' + String(e && e.message || e));
  }
}
