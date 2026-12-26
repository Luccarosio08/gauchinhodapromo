// Gera as artes do carrossel do feed (1080x1350, JPEG):
//   /api/post?n=123&pos=2&total=5   → uma oferta (posição 2 de 5)
//   /api/post?capa=1&ns=12,34,56,78,90&titulo=TOP%205%20DO%20DIA  → capa com as fotos das ofertas
// Até 25/12/2026 as artes saem com tema de Natal (luzinhas, neve e faixa "ESPECIAL DE NATAL").
let satori, sharp;
async function libs() { if (!satori) { satori = (await import('satori')).default; sharp = (await import('sharp')).default; } }

const SITE = 'https://www.gauchinhodapromo.com.br';
const W = 1080, H = 1350;
const FIM_NATAL = Date.parse('2026-12-26T03:00:00Z');   // até o fim do dia 25/12 (horário de Brasília)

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
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`foto ${r.status}: ${url}`);
  const buf = Buffer.from(await r.arrayBuffer());
  const opts = fundo ? { fit: 'contain', background: fundo } : { fit: 'inside' };
  const png = await sharp(buf).resize(w, h, opts).png().toBuffer();
  return 'data:image/png;base64,' + png.toString('base64');
}
const brl = v => {
  const s = (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return 'R$ ' + (s.endsWith(',00') ? s.slice(0, -3) : s);
};
const h = (type, style, ...children) => ({ type, props: { style, children: children.length === 1 ? children[0] : children } });
const img = (src, style) => ({ type: 'img', props: { src, style } });
const vazio = () => h('div', { display: 'flex' }, '');
const SETA = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="64" viewBox="0 0 80 64"><path d="M4 22 H48 V4 L78 32 L48 60 V42 H4 Z" fill="#ffcd00" stroke="#8b1510" stroke-width="4" stroke-linejoin="round"/></svg>').toString('base64');

// enfeites de Natal: luzinhas em cima e flocos de neve espalhados (posições fixas, sem sorteio)
function enfeites(natal) {
  if (!natal) return [];
  const cores = ['#ff3b3b', '#ffd400', '#2ecc71', '#3ba3ff', '#ff8c1a'];
  const luzes = Array.from({ length: 13 }, (_, i) => h('div', {
    display: 'flex', position: 'absolute', left: 24 + i * 82, top: 22 + Math.round(Math.sin(i * 1.3) * 12),
    width: 26, height: 34, borderRadius: 14, background: cores[i % 5], boxShadow: `0 0 22px ${cores[i % 5]}`,
  }, ''));
  const neve = Array.from({ length: 46 }, (_, i) => {
    const s = 4 + ((i * 7) % 8);
    return h('div', { display: 'flex', position: 'absolute', left: (i * 263) % W, top: 90 + ((i * 397) % 860), width: s, height: s, borderRadius: s, background: 'rgba(255,255,255,0.55)' }, '');
  });
  return [...neve, ...luzes];
}

function fundo(natal, ...filhos) {
  return h('div', {
    width: W, height: H, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative',
    backgroundImage: 'radial-gradient(circle at 50% 55%, #1d7a45 0%, #0f4d2b 55%, #082a18 100%)', fontFamily: 'Pop',
  }, ...enfeites(natal), ...filhos);
}

function faixaNatal(natal) {
  return natal ? h('div', { display: 'flex', marginTop: 10, fontFamily: 'Anton', fontSize: 34, color: '#ffffff', background: '#da291c', padding: '4px 28px', borderRadius: 12, letterSpacing: 2 }, 'ESPECIAL DE NATAL') : vazio();
}

function rodape(gaucho, texto) {
  return h('div', { display: 'flex', position: 'absolute', left: 30, right: 30, bottom: 26, alignItems: 'flex-end' },
    img(gaucho, { width: 170, height: 255, objectFit: 'contain' }),
    h('div', { display: 'flex', flexDirection: 'column', marginLeft: 18, marginBottom: 22, flexGrow: 1 },
      h('div', { display: 'flex', background: '#ffffff', color: '#0a3a22', fontFamily: 'Anton', fontSize: 44, lineHeight: 1.1, padding: '16px 26px', borderRadius: 30, border: '5px solid #0a3a22' }, texto),
      h('div', { display: 'flex', marginTop: 12, marginLeft: 8, fontSize: 28, fontWeight: 700, color: '#ffcd00' }, '@gauchinhodapromo')));
}

export function arteOferta(p, foto, gaucho, pos, total, natal) {
  const de = Number(p.de) || 0, por = Number(p.por) || 0;
  const off = de > por ? Math.round((1 - por / de) * 100) : 0;
  let nome = String(p.nome || '').replace(/\s+/g, ' ').trim();
  if (nome.length > 64) nome = nome.slice(0, 62).replace(/\s+\S*$/, '') + '…';
  const loja = p.loja === 'sh' ? { t: 'Shopee', bg: '#ee4d2d', c: '#ffffff' } : { t: 'Mercado Livre', bg: '#ffe600', c: '#2d3277' };
  return fundo(natal,
    h('div', { display: 'flex', alignItems: 'center', marginTop: natal ? 86 : 50 },
      pos ? h('div', { display: 'flex', fontFamily: 'Anton', fontSize: 64, color: '#0a3a22', background: '#ffcd00', width: 104, height: 104, borderRadius: 52, justifyContent: 'center', alignItems: 'center', marginRight: 22 }, `#${pos}`) : vazio(),
      h('div', { display: 'flex', flexDirection: 'column' },
        h('div', { display: 'flex', fontFamily: 'Anton', fontSize: 66, color: '#ffffff', textShadow: '0 6px 0 #8b1510' }, 'OLHA ESSE ', h('span', { color: '#ffcd00', marginLeft: 18 }, 'PREÇO!')),
        h('div', { display: 'flex', marginTop: 4 }, h('div', { display: 'flex', fontSize: 28, fontWeight: 700, padding: '4px 22px', borderRadius: 999, background: loja.bg, color: loja.c }, loja.t)))),
    h('div', {
      display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', marginTop: 26, width: 860, padding: '26px 30px 24px',
      background: '#fffdf6', borderRadius: 44, border: '7px solid #ffcd00', boxShadow: '0 14px 0 #b89a1c',
    },
      img(foto, { width: 500, height: 500, borderRadius: 24 }),
      off > 0 ? h('div', { display: 'flex', position: 'absolute', right: 24, top: 24, background: '#da291c', color: '#fff', fontFamily: 'Anton', fontSize: 58, padding: '4px 22px', borderRadius: 22, transform: 'rotate(6deg)', boxShadow: '0 6px 0 #9e1c12' }, `-${off}%`) : vazio(),
      h('div', { display: 'flex', textAlign: 'center', justifyContent: 'center', marginTop: 16, fontFamily: 'Anton', fontSize: 44, lineHeight: 1.12, color: '#0a3a22' }, nome),
      h('div', { display: 'flex', alignItems: 'center', marginTop: 14 },
        de > por ? h('div', { display: 'flex', fontSize: 32, color: '#7a6a3a', fontWeight: 500, marginRight: 20 }, 'de ', h('span', { textDecoration: 'line-through', color: '#a33', marginLeft: 8 }, brl(de))) : vazio(),
        h('div', { display: 'flex', fontFamily: 'Anton', fontSize: 96, color: '#ffffff', background: '#007a33', padding: '0 34px', borderRadius: 26, boxShadow: '0 8px 0 #00451c', lineHeight: 1.2 }, brl(por)))),
    pos && total ? h('div', { display: 'flex', position: 'absolute', top: natal ? 92 : 56, right: 36, fontSize: 28, fontWeight: 700, color: '#d8efe0' }, `${pos}/${total}`) : vazio(),
    rodape(gaucho, 'Comenta QUERO que eu te mando o link!'),
  );
}

export function arteCapa(fotos, gaucho, titulo, natal) {
  const [t1, ...t2] = String(titulo || 'TOP 5 DO DIA').toUpperCase().split(' ');
  return fundo(natal,
    h('div', { display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: natal ? 80 : 50 },
      faixaNatal(natal),
      h('div', { display: 'flex', fontFamily: 'Anton', fontSize: 120, lineHeight: 1.05, color: '#ffffff', textShadow: '0 8px 0 #8b1510', marginTop: 10 }, t1 + ' ', h('span', { color: '#ffcd00', marginLeft: 26 }, t2.join(' '))),
      h('div', { display: 'flex', fontSize: 40, fontWeight: 700, color: '#ffffff', marginTop: 4 }, 'as ofertas mais barbadas de hoje')),
    h('div', { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', width: 1000, marginTop: 30 },
      ...fotos.slice(0, 6).map(f => h('div', { display: 'flex', margin: 10, background: '#ffffff', borderRadius: 26, border: '6px solid #ffcd00', padding: 8 }, img(f, { width: 270, height: 270, borderRadius: 18 })))),
    h('div', { display: 'flex', position: 'absolute', right: 40, bottom: 120, alignItems: 'center' },
      h('div', { display: 'flex', fontFamily: 'Anton', fontSize: 58, color: '#ffffff', textShadow: '0 5px 0 #8b1510', marginRight: 14 }, 'ARRASTA'),
      img(SETA, { width: 80, height: 64 })),
    h('div', { display: 'flex', position: 'absolute', left: 30, bottom: 26, alignItems: 'flex-end' },
      img(gaucho, { width: 200, height: 300, objectFit: 'contain' }),
      h('div', { display: 'flex', marginLeft: 10, marginBottom: 40, fontSize: 32, fontWeight: 700, color: '#ffcd00' }, '@gauchinhodapromo')),
  );
}

export default async function handler(req, res) {
  try {
    await libs();
    const natal = Date.now() < FIM_NATAL;
    const j = await (await fetch(`${SITE}/ofertas.json?n=${Date.now()}`)).json();
    const porN = new Map((j.produtos || []).map(p => [Number(p.n), p]));
    const fs = await fontes();
    if (!gauchoCache) gauchoCache = await imagem(`${SITE}/gauchinho-corpo.webp`, 400, 600);
    let arte;
    if (req.query.capa) {
      const ps = String(req.query.ns || '').split(',').map(Number).map(n => porN.get(n)).filter(p => p && p.loja !== 'amz' && p.foto);
      if (!ps.length) { res.status(404).send('nenhuma oferta encontrada'); return; }
      // uma foto que não baixa (link da loja fora do ar) não derruba a capa: fica só sem ela
      const fotos = (await Promise.allSettled(ps.slice(0, 6).map(p => imagem(p.foto, 400, 400, '#ffffff'))))
        .filter(r => r.status === 'fulfilled').map(r => r.value);
      if (!fotos.length) { res.status(404).send('nenhuma foto das ofertas baixou'); return; }
      arte = arteCapa(fotos, gauchoCache, String(req.query.titulo || 'TOP 5 DO DIA').slice(0, 30), natal);
    } else {
      const p = porN.get(Number(req.query.n));
      if (!p) { res.status(404).send('oferta não encontrada'); return; }
      if (p.loja === 'amz') { res.status(400).send('ofertas da Amazon não viram post'); return; }
      const foto = await imagem(p.foto, 600, 600, '#ffffff');
      arte = arteOferta(p, foto, gauchoCache, Number(req.query.pos) || 0, Number(req.query.total) || 0, natal);
    }
    const svg = await satori(arte, { width: W, height: H, fonts: fs });
    const jpg = await sharp(Buffer.from(svg)).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, s-maxage=900, max-age=300');
    res.status(200).send(jpg);
  } catch (e) {
    res.status(500).send('erro: ' + String(e && e.message || e));
  }
}
