import { uzaklik, merkezBul, kayitUret, enerjiOrani, ORNEK_IST, ORNEK_MERKEZ, ornekKayit } from './core.mjs';

const $ = id => document.getElementById(id);
const ANAHTAR = 'deprem-merkezi-v1';
const kacama = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sayi = (x, d = 1) => x.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
// Bir ondalığa yuvarlayıp işaret koyar; yuvarlanınca 0 olan küçük eksi değer "−0,0" diye görünmesin
const isaretli = v => { const y = Math.round(v * 10) / 10; return y < 0 ? `−${sayi(-y)}` : sayi(Math.abs(y)); };
const RENK = ['#5fd7ff', '#5fcf7a', '#ffcf3a', '#ff8a3d', '#c9a0ff', '#ff8f86', '#fff1d2', '#7fe0c4'];
const ALAN = 300;

let veri = { istasyonlar: ornekKayit(), gercek: { ...ORNEK_MERKEZ }, ml: 4.6, gurultu: 0.1 };
let tohum = 1;

function kaydet() { try { localStorage.setItem(ANAHTAR, JSON.stringify(veri)); } catch { /* özel pencere */ } }
function yukle() {
  try {
    const d = JSON.parse(localStorage.getItem(ANAHTAR) || 'null');
    if (!Array.isArray(d?.istasyonlar) || !d.istasyonlar.length) return;
    const s = (v, a, b) => (typeof v === 'number' && v >= a && v <= b ? v : null);
    veri = {
      istasyonlar: d.istasyonlar.slice(0, 8).map((i, k) => ({ ad: String(i.ad ?? `İstasyon ${k + 1}`).slice(0, 24), x: s(i.x, -1000, 1000) ?? 0, y: s(i.y, -1000, 1000) ?? 0, p: s(i.p, -1e5, 1e5), s: s(i.s, -1e5, 1e5), genlik: s(i.genlik, 0, 1e6) })),
      gercek: d.gercek && s(d.gercek.x, -1000, 1000) !== null && s(d.gercek.y, -1000, 1000) !== null ? { x: d.gercek.x, y: d.gercek.y } : null,
      ml: s(d.ml, 2, 7) ?? 4.6, gurultu: s(d.gurultu, 0, 0.5) ?? 0.1,
    };
  } catch { /* bozuk kayıt */ }
}
const oku = v => { const t = String(v).trim().replace(',', '.'); return /^-?\d+(\.\d+)?$/.test(t) ? parseFloat(t) : null; };

// ---------- Tablo ----------
const ALANLAR = [['x', -1000, 1000], ['y', -1000, 1000], ['p', -1e5, 1e5], ['s', -1e5, 1e5], ['genlik', 0, 1e6]];
function tabloCiz() {
  $('istasyonlar').innerHTML = veri.istasyonlar.map((i, k) => `<tr>
    <td><span class="nokta" style="background:${RENK[k % RENK.length]}"></span><input class="ad" data-k="${k}" value="${kacama(i.ad)}" maxlength="24" aria-label="${k + 1}. istasyonun adı"></td>
    ${ALANLAR.map(([a]) => `<td><input class="sayi" data-k="${k}" data-a="${a}" inputmode="decimal" value="${i[a] === null || i[a] === undefined ? '' : String(i[a]).replace('.', ',')}" aria-label="${kacama(i.ad)} ${a}"></td>`).join('')}
    <td><button class="kucuk" data-sil="${k}" ${veri.istasyonlar.length <= 1 ? 'disabled' : ''} aria-label="${kacama(i.ad)} sil">×</button></td></tr>`).join('');
  const t = $('istasyonlar');
  t.querySelectorAll('input.ad').forEach(e => { e.oninput = () => { veri.istasyonlar[+e.dataset.k].ad = e.value.trim() || `İstasyon ${+e.dataset.k + 1}`; degisti(); }; });
  t.querySelectorAll('input.sayi').forEach(e => {
    e.oninput = () => {
      const [, alt, ust] = ALANLAR.find(a => a[0] === e.dataset.a);
      const v = e.value.trim() === '' ? null : oku(e.value);
      const iyi = e.value.trim() === '' || (v !== null && v >= alt && v <= ust);
      e.classList.toggle('hatali', !iyi);
      if (iyi) { veri.istasyonlar[+e.dataset.k][e.dataset.a] = v; veri.gercek = null; degisti(); }
    };
  });
  t.querySelectorAll('[data-sil]').forEach(b => { b.onclick = () => { veri.istasyonlar.splice(+b.dataset.sil, 1); veri.gercek = null; degisti(true); }; });
}
$('ekle').onclick = () => { if (veri.istasyonlar.length < 8) { veri.istasyonlar.push({ ad: `İstasyon ${veri.istasyonlar.length + 1}`, x: 150, y: 150, p: null, s: null, genlik: null }); degisti(true); } };
$('ornek').onclick = () => { veri = { istasyonlar: ornekKayit(), gercek: { ...ORNEK_MERKEZ }, ml: 4.6, gurultu: 0.1 }; ayarDoldur(); degisti(true); };

function ayarDoldur() {
  $('ml').value = veri.ml; $('gur').value = veri.gurultu;
  $('mlYazi').textContent = sayi(veri.ml); $('gurYazi').textContent = `±${sayi(veri.gurultu, 2)} sn`;
}
$('ml').oninput = () => { veri.ml = +$('ml').value; $('mlYazi').textContent = sayi(veri.ml); if (veri.gercek) uret(veri.gercek); else degisti(); };
$('gur').oninput = () => { veri.gurultu = +$('gur').value; $('gurYazi').textContent = `±${sayi(veri.gurultu, 2)} sn`; if (veri.gercek) uret(veri.gercek); else degisti(); };
function uret(m) {
  veri.gercek = { x: Math.round(m.x), y: Math.round(m.y) };
  veri.istasyonlar = kayitUret(veri.istasyonlar.map(({ ad, x, y }) => ({ ad, x, y })), veri.gercek, { ml: veri.ml, gurultu: veri.gurultu, tohum: tohum++ });
  degisti(true);
}

let zaman = 0;
function degisti(tablo = false) { kaydet(); if (tablo) tabloCiz(); clearTimeout(zaman); zaman = setTimeout(hesap, 60); }

// ---------- Hesap ve çizim ----------
function hesap() {
  const r = merkezBul(veri.istasyonlar);
  ozetCiz(r); haritaCiz(r); kayitCiz(r); karsilastirCiz(r);
}

function ozetCiz(r) {
  const o = $('ozet');
  if (!r.yeterli) {
    o.className = 'kart ozet';
    o.innerHTML = `<h2>En az 3 istasyon lazım</h2><p class="not">Şu an P ve S zamanı geçerli ${r.kullanilan} istasyon var. Bir istasyonun uzaklığı bir çember verir; iki çember iki noktada kesişir; üçüncüsü hangisi olduğunu söyler.</p>`;
    return;
  }
  const sapma = veri.gercek ? Math.hypot(r.x - veri.gercek.x, r.y - veri.gercek.y) : null;
  o.className = 'kart ozet' + (r.ayna ? ' uyari' : '');
  o.innerHTML = `<h2>Merkez üssü</h2>
    <div class="dev">${r.ml === null ? '—' : sayi(r.ml)} <small>büyüklük (ML)</small></div>
    <div class="kutular">
      <div><b>${Math.round(r.x)}, ${Math.round(r.y)}</b><span>x, y (km)</span></div>
      <div><b>${isaretli(r.olus)} sn</b><span>oluş zamanı</span></div>
      <div><b>±${sayi(r.rms)} km</b><span>çemberlerin uyumu</span></div>
      ${sapma !== null ? `<div><b>${sayi(sapma)} km</b><span>gerçek yerden sapma</span></div>` : ''}
    </div>
    ${r.ayna ? `<p class="uyari-satir">⚠️ ${r.dogrusal ? 'İstasyonlar neredeyse bir doğru üzerinde; ' : ''}çemberler iki yerde de iyi kesişiyor. Öteki olası yer: ${Math.round(r.ayna.x)}, ${Math.round(r.ayna.y)}. Doğrunun dışında bir istasyon daha eklemek gerekir.</p>` : ''}
    <p class="not">Çemberlerin uyumu: her istasyonun ölçülen uzaklığı ile bulunan merkeze gerçek uzaklığı arasındaki farkların karesel ortalaması. Küçükse kayıtlar birbiriyle tutarlı.</p>`;
}

function haritaCiz(r) {
  const kap = $('harita');
  const W = Math.max(280, Math.min(560, Math.round(kap.clientWidth || 520)));
  const pay = 16;
  const st = veri.istasyonlar;
  // Görünen alan: 0–300 km, istasyonlar dışarıdaysa genişlet
  const xs = [0, ALAN, ...st.map(s => s.x)], ys = [0, ALAN, ...st.map(s => s.y)];
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const olcek = (W - 2 * pay) / Math.max(x1 - x0, y1 - y0);
  const H = Math.round((y1 - y0) * olcek + 2 * pay);
  const X = x => pay + (x - x0) * olcek, Y = y => pay + (y - y0) * olcek;
  const izgara = [];
  for (let v = Math.ceil(x0 / 50) * 50; v <= x1; v += 50) izgara.push(`<line x1="${X(v)}" x2="${X(v)}" y1="${Y(y0)}" y2="${Y(y1)}" class="izgara"/>`);
  for (let v = Math.ceil(y0 / 50) * 50; v <= y1; v += 50) izgara.push(`<line x1="${X(x0)}" x2="${X(x1)}" y1="${Y(v)}" y2="${Y(v)}" class="izgara"/>`);
  const cemberler = st.map((s, k) => (Number.isFinite(s.p) && Number.isFinite(s.s) && s.s > s.p
    ? `<circle cx="${X(s.x)}" cy="${Y(s.y)}" r="${uzaklik(s.s - s.p) * olcek}" fill="none" stroke="${RENK[k % RENK.length]}" stroke-width="1.5" opacity="0.75"/>` : '')).join('');
  const istasyon = st.map((s, k) => `<g><path d="M${X(s.x)} ${Y(s.y) - 8} l7 12 h-14 z" fill="${RENK[k % RENK.length]}" stroke="#0d0709"/><text x="${X(s.x)}" y="${Y(s.y) + 18}" text-anchor="middle" class="etiket">${kacama(s.ad)}</text></g>`).join('');
  const yildiz = (x, y, renk, buyuk = 1) => {
    const n = [];
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = (k % 2 ? 4.5 : 11) * buyuk; n.push(`${(X(x) + rr * Math.cos(a)).toFixed(1)},${(Y(y) + rr * Math.sin(a)).toFixed(1)}`); }
    return `<polygon points="${n.join(' ')}" fill="${renk}" stroke="#0d0709" stroke-width="1.5"/>`;
  };
  kap.innerHTML = `<svg class="grafik" id="haritaSvg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="İstasyonlar, uzaklık çemberleri ve bulunan merkez üssü">
    <rect x="${X(x0)}" y="${Y(y0)}" width="${(x1 - x0) * olcek}" height="${(y1 - y0) * olcek}" class="zemin"/>
    ${izgara.join('')}
    ${cemberler}
    ${veri.gercek ? `<g><line x1="${X(veri.gercek.x) - 7}" y1="${Y(veri.gercek.y) - 7}" x2="${X(veri.gercek.x) + 7}" y2="${Y(veri.gercek.y) + 7}" class="gercek"/><line x1="${X(veri.gercek.x) + 7}" y1="${Y(veri.gercek.y) - 7}" x2="${X(veri.gercek.x) - 7}" y2="${Y(veri.gercek.y) + 7}" class="gercek"/></g>` : ''}
    ${r.yeterli && r.ayna ? yildiz(r.ayna.x, r.ayna.y, '#7a6a50', 0.8) : ''}
    ${r.yeterli ? yildiz(r.x, r.y, '#ff5a4e') : ''}
    ${istasyon}
    <text x="${X(x1) - 4}" y="${Y(y1) - 6}" text-anchor="end" class="etiket soluk">kare: 50 km</text>
  </svg>
  <div class="lejant"><span><i class="yildiz"></i>bulunan merkez</span>${veri.gercek ? '<span><i class="carpi">×</i>gerçek yer (deneme)</span>' : ''}<span>çember: istasyonun S−P süresinden uzaklığı</span></div>`;
  // Tıklayınca o noktada deprem üret
  $('haritaSvg').onclick = e => {
    const b = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - b.left) * (W / b.width), py = (e.clientY - b.top) * (H / b.height);
    uret({ x: x0 + (px - pay) / olcek, y: y0 + (py - pay) / olcek });
  };
}

function kayitCiz(r) {
  const st = veri.istasyonlar;
  const gec = st.filter(s => Number.isFinite(s.s)).map(s => s.s);
  const bas = Math.min(0, ...st.filter(s => Number.isFinite(s.p)).map(s => s.p)) - 2;
  const son = (gec.length ? Math.max(...gec) : 60) + 12;
  const W = 520, h = 42;
  const X = t => 70 + ((t - bas) / (son - bas)) * (W - 80);
  $('kayitlar').innerHTML = `<svg class="grafik" viewBox="0 0 ${W} ${st.length * h + 22}" role="img" aria-label="İstasyonların sismogramları">`
    + st.map((s, k) => {
      const y0 = k * h + h / 2;
      if (!Number.isFinite(s.p) || !Number.isFinite(s.s)) return `<text x="0" y="${y0 + 4}" class="etiket">${kacama(s.ad)}</text><text x="70" y="${y0 + 4}" class="etiket soluk">kayıt yok</text>`;
      // Uydurma bir iz: P'den sonra küçük, S'den sonra büyük ve sönen salınım
      const ust = Math.min(1, Math.max(0.25, (s.genlik || 10) / 40));
      const pts = [];
      for (let t = bas; t <= son; t += 0.12) {
        let a = 0;
        if (t >= s.p) a += 0.22 * Math.exp(-(t - s.p) / 6) * Math.sin((t - s.p) * 9.1);
        if (t >= s.s) a += ust * Math.exp(-(t - s.s) / 5) * Math.sin((t - s.s) * 6.3 + 0.7);
        pts.push(`${X(t).toFixed(1)},${(y0 - a * (h / 2 - 3)).toFixed(1)}`);
      }
      return `<text x="0" y="${y0 + 4}" class="etiket">${kacama(s.ad.length > 10 ? s.ad.slice(0, 9) + '…' : s.ad)}</text>
        <polyline points="${pts.join(' ')}" fill="none" stroke="${RENK[k % RENK.length]}" stroke-width="1.2"/>
        <line x1="${X(s.p)}" x2="${X(s.p)}" y1="${y0 - h / 2 + 4}" y2="${y0 + h / 2 - 4}" class="p"/><text x="${X(s.p) + 3}" y="${y0 - h / 2 + 11}" class="etiket p-yazi">P</text>
        <line x1="${X(s.s)}" x2="${X(s.s)}" y1="${y0 - h / 2 + 4}" y2="${y0 + h / 2 - 4}" class="s"/><text x="${X(s.s) + 3}" y="${y0 - h / 2 + 11}" class="etiket s-yazi">S</text>`;
    }).join('')
    + `<text x="70" y="${st.length * h + 16}" class="etiket soluk">${sayi(bas, 0)} sn</text><text x="${W - 10}" y="${st.length * h + 16}" text-anchor="end" class="etiket soluk">${sayi(son, 0)} sn</text></svg>
    <div class="tablo-kap"><table class="ozet-tablo"><thead><tr><th>İstasyon</th><th>S − P</th><th>Uzaklık</th><th>ML</th><th>Çembere uzaklık</th></tr></thead><tbody>`
    + st.map((s, k) => {
      const ok = Number.isFinite(s.p) && Number.isFinite(s.s) && s.s > s.p;
      const j = r.yeterli ? veri.istasyonlar.filter(x => Number.isFinite(x.p) && Number.isFinite(x.s) && x.s > x.p).indexOf(s) : -1;
      return `<tr><td><span class="nokta" style="background:${RENK[k % RENK.length]}"></span>${kacama(s.ad)}</td>
        <td>${ok ? `${sayi(s.s - s.p)} sn` : '—'}</td><td>${ok ? `${Math.round(uzaklik(s.s - s.p))} km` : '—'}</td>
        <td>${ok && s.genlik > 0 ? sayi(r.mlTek?.[j] ?? 0) : '—'}</td><td>${j >= 0 ? `${Math.round(r.artiklar[j] * 10) > 0 ? '+' : ''}${isaretli(r.artiklar[j])} km` : '—'}</td></tr>`;
    }).join('') + '</tbody></table></div>';
}

function karsilastirCiz(r) {
  const m = r.yeterli && r.ml !== null ? r.ml : veri.ml;
  const satir = d => `<tr><td>${sayi(m + d)}</td><td>${sayi(10 ** d, d < 0 ? 2 : 0)} kat</td><td>${enerjiOrani(d) >= 1 ? `${Math.round(enerjiOrani(d)).toLocaleString('tr-TR')} kat` : `${sayi(enerjiOrani(d), 3)} kat`}</td></tr>`;
  $('karsilastir').innerHTML = `<p class="not">Büyüklük cetveli logaritmiktir. Bu depremi (${sayi(m)}) başka büyüklüklerle karşılaştırırsak:</p>
    <table class="ozet-tablo"><thead><tr><th>Büyüklük</th><th>Sarsıntı genliği</th><th>Açığa çıkan enerji</th></tr></thead><tbody>${[-1, 1, 2].map(satir).join('')}</tbody></table>
    <p class="not">Yani bir büyüklük fark, sismograftaki salınımı 10 kat, enerjiyi yaklaşık 32 kat büyütür.</p>`;
}

let boyut = 0;
addEventListener('resize', () => { clearTimeout(boyut); boyut = setTimeout(hesap, 120); });

if (!new URLSearchParams(location.search).has('ornek')) yukle();
ayarDoldur();
tabloCiz();
hesap();
