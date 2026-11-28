// Deprem Merkezi: istasyonlardaki P ve S dalgası varış zamanlarından depremin uzaklığını,
// merkez üssünü (en az 3 istasyonla) ve yerel büyüklüğünü (ML) bulan öğretici bir hesap.
// Düz bir harita varsayıyorum (birkaç yüz km'lik bölge), derinliği yok sayıyorum. Gerçek bir uyarı aracı değildir.

export const VP = 6.0;   // km/sn, kabukta P dalgası (yaklaşık)
export const VS = 3.5;   // km/sn, kabukta S dalgası (yaklaşık)

// S−P süresinden uzaklık: d/Vs − d/Vp = Δt  →  d = Δt · Vp·Vs / (Vp − Vs)
export const kat = (vp = VP, vs = VS) => (vp * vs) / (vp - vs);
export function uzaklik(spSn, vp = VP, vs = VS) { return spSn * kat(vp, vs); }

// Yerel büyüklük (Richter'in ML'i), Wood-Anderson sismografındaki en büyük genlik A (mm) ve S−P süresiyle.
// Lillie'nin nomogramının denklemi: ML = log10(A) + 3·log10(8·Δt) − 2,92
export function yerelBuyukluk(genlikMm, spSn) { return Math.log10(genlikMm) + 3 * Math.log10(8 * spSn) - 2.92; }
export function genlikIcin(ml, spSn) { return 10 ** (ml - 3 * Math.log10(8 * spSn) + 2.92); }

// Büyüklük farkının anlamı: genlik 10^ΔM kat, açığa çıkan enerji yaklaşık 10^(1,5·ΔM) kat (Gutenberg–Richter)
export const genlikOrani = dM => 10 ** dM;
export const enerjiOrani = dM => 10 ** (1.5 * dM);

// ---------- Merkez üssü ----------
// istasyonlar: [{ ad, x, y (km), p (sn), s (sn), genlik (mm) }]
// Her istasyonun uzaklığından bir çember çıkar; çemberlerin kesiştiği nokta merkez üssü.
// Ölçümler gürültülü olduğu için Σ(|q − si| − ri)² toplamını en küçük yapan q noktasını ararım:
// önce kaba bir ızgara, sonra Gauss–Newton ile inceltme. Bölgede ikinci bir iyi çözüm (ayna noktası) varsa haber veririm.
export function merkezBul(istasyonlar, { vp = VP, vs = VS, alan = null } = {}) {
  const st = istasyonlar.filter(i => Number.isFinite(i.p) && Number.isFinite(i.s) && i.s > i.p);
  if (st.length < 3) return { yeterli: false, kullanilan: st.length };
  const r = st.map(i => uzaklik(i.s - i.p, vp, vs));
  const hata = (x, y) => st.reduce((a, s, k) => a + (Math.hypot(x - s.x, y - s.y) - r[k]) ** 2, 0);

  // Arama alanı: istasyonların kutusu, en büyük uzaklık kadar genişletilmiş
  const xs = st.map(s => s.x), ys = st.map(s => s.y), rMax = Math.max(...r);
  const kutu = alan ?? { x0: Math.min(...xs) - rMax, x1: Math.max(...xs) + rMax, y0: Math.min(...ys) - rMax, y1: Math.max(...ys) + rMax };
  const N = 80, adayler = [];
  for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) {
    const x = kutu.x0 + (kutu.x1 - kutu.x0) * a / N, y = kutu.y0 + (kutu.y1 - kutu.y0) * b / N;
    adayler.push({ x, y, h: hata(x, y) });
  }
  adayler.sort((p, q) => p.h - q.h);

  const incelt = (x, y) => {
    for (let k = 0; k < 60; k++) {
      // Gauss–Newton: artık f_i = |q−s_i| − r_i, Jacobian satırı = (q−s_i)/|q−s_i|
      let a11 = 0, a12 = 0, a22 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < st.length; i++) {
        const dx = x - st[i].x, dy = y - st[i].y, d = Math.hypot(dx, dy) || 1e-9;
        const jx = dx / d, jy = dy / d, f = d - r[i];
        a11 += jx * jx; a12 += jx * jy; a22 += jy * jy; b1 += jx * f; b2 += jy * f;
      }
      const det = a11 * a22 - a12 * a12;
      if (Math.abs(det) < 1e-12) break;
      const ux = (a22 * b1 - a12 * b2) / det, uy = (a11 * b2 - a12 * b1) / det;
      x -= ux; y -= uy;
      if (Math.hypot(ux, uy) < 1e-7) break;
    }
    return { x, y, h: hata(x, y) };
  };

  // En iyi birkaç ızgara noktasından incelt; birbirinden uzak iyi çözümleri ayrı tut
  const cozumler = [];
  for (const a of adayler.slice(0, 40)) {
    const c = incelt(a.x, a.y);
    if (!Number.isFinite(c.x)) continue;
    if (!cozumler.some(z => Math.hypot(z.x - c.x, z.y - c.y) < 2)) cozumler.push(c);
  }
  cozumler.sort((p, q) => p.h - q.h);
  const en = cozumler[0];
  const rms = Math.sqrt(en.h / st.length);
  // İkinci çözüm de neredeyse aynı iyilikteyse (ör. istasyonlar bir doğru üzerinde) merkez belirsizdir
  const ikinci = cozumler.find(c => Math.hypot(c.x - en.x, c.y - en.y) > 10 && c.h <= Math.max(en.h * 1.5, en.h + st.length * 1));

  const artiklar = st.map((s, k) => Math.hypot(en.x - s.x, en.y - s.y) - r[k]);
  // Oluş zamanı: her istasyonda P varışı − yol/Vp; ortalaması
  const olus = st.reduce((a, s) => a + (s.p - Math.hypot(en.x - s.x, en.y - s.y) / vp), 0) / st.length;
  const ml = st.filter(s => s.genlik > 0).map(s => yerelBuyukluk(s.genlik, s.s - s.p));
  return {
    yeterli: true, x: en.x, y: en.y, rms, artiklar, uzakliklar: r, olus,
    ml: ml.length ? ml.reduce((a, b) => a + b, 0) / ml.length : null, mlTek: ml,
    ayna: ikinci ? { x: ikinci.x, y: ikinci.y } : null,
    dogrusal: dogrusalMi(st), kullanilan: st.length,
  };
}

// İstasyonlar neredeyse tek bir doğru üzerinde mi? (en uzun kenara göre üçgen yüksekliği küçükse)
export function dogrusalMi(st) {
  if (st.length < 3) return true;
  // Ortalama etrafındaki yayılımın küçük öz değeri / büyük öz değeri
  const mx = st.reduce((a, s) => a + s.x, 0) / st.length, my = st.reduce((a, s) => a + s.y, 0) / st.length;
  let sxx = 0, syy = 0, sxy = 0;
  for (const s of st) { sxx += (s.x - mx) ** 2; syy += (s.y - my) ** 2; sxy += (s.x - mx) * (s.y - my); }
  const iz = sxx + syy, det = sxx * syy - sxy * sxy;
  const kok = Math.sqrt(Math.max(0, iz * iz / 4 - det));
  const buyuk = iz / 2 + kok, kucuk = iz / 2 - kok;
  return buyuk > 0 && kucuk / buyuk < 0.01;
}

// ---------- Sentetik deprem (deneme ve örnek için) ----------
export function rastgele(tohum) { let s = tohum >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
// Gerçek bir merkezden istasyonlara varış zamanları üret. gurultu: saniye cinsinden en büyük rastgele hata
export function kayitUret(istasyonlar, merkez, { ml = 4.5, olus = 0, gurultu = 0, tohum = 1, vp = VP, vs = VS } = {}) {
  const r = rastgele(tohum);
  const yuvarla = v => Math.round(v * 10) / 10;
  return istasyonlar.map(i => {
    const d = Math.hypot(merkez.x - i.x, merkez.y - i.y);
    const p = olus + d / vp + (r() - 0.5) * 2 * gurultu;
    const s = olus + d / vs + (r() - 0.5) * 2 * gurultu;
    const sp = Math.max(0.1, s - p);
    return { ...i, p: yuvarla(p), s: yuvarla(s), genlik: Math.round(genlikIcin(ml, sp) * 10) / 10 };
  });
}

// ---------- Uydurma örnek: 300 × 300 km'lik bir bölge, dört istasyon ----------
export const ORNEK_MERKEZ = { x: 142, y: 163 };
export const ORNEK_IST = [
  { ad: 'Kuzeybatı', x: 48, y: 62 },
  { ad: 'Kuzeydoğu', x: 251, y: 78 },
  { ad: 'Güney', x: 118, y: 276 },
  { ad: 'Güneydoğu', x: 238, y: 241 },
];
export const ornekKayit = () => kayitUret(ORNEK_IST, ORNEK_MERKEZ, { ml: 4.6, olus: 0, gurultu: 0.08, tohum: 2026 });
