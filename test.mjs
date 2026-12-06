import assert from 'node:assert/strict';
import {
  VP, VS, kat, uzaklik, yerelBuyukluk, genlikIcin, genlikOrani, enerjiOrani, merkezBul, dogrusalMi, kayitUret, rastgele,
  ORNEK_IST, ORNEK_MERKEZ, ornekKayit,
} from './core.mjs';

let sayac = 0;
const kontrol = (ad, fn) => { try { fn(); sayac++; } catch (e) { console.error('✗ ' + ad); throw e; } };
const yakin = (a, b, tol, ad = '') => assert.ok(Math.abs(a - b) <= tol, `${ad} ${a} ≉ ${b} (±${tol})`);

// ---------- Uzaklık ----------
kontrol('S−P katsayısı: 6 ve 3,5 km/sn için 8,4 km/sn', () => yakin(kat(), 8.4, 1e-12));
kontrol('10 saniyelik S−P farkı 84 km', () => yakin(uzaklik(10), 84, 1e-9));
kontrol('Tanım: 84 km’de S, P’den tam 10 sn sonra gelir', () => yakin(84 / VS - 84 / VP, 10, 1e-9));

// ---------- Büyüklük ----------
kontrol('Yerel büyüklük denklemi ve tersi birbirini tutar', () => {
  for (const ml of [2, 3.5, 4.6, 6]) for (const sp of [3, 12, 40]) yakin(yerelBuyukluk(genlikIcin(ml, sp), sp), ml, 1e-12);
});
kontrol('Aynı uzaklıkta genlik 10 kat artınca büyüklük 1 artar', () => yakin(yerelBuyukluk(230, 24) - yerelBuyukluk(23, 24), 1, 1e-12));
kontrol('Büyüklük 1 artınca enerji yaklaşık 32 kat, 2 artınca 1000 kat', () => {
  yakin(enerjiOrani(1), 31.62, 0.01);
  yakin(enerjiOrani(2), 1000, 1e-9);
  assert.equal(genlikOrani(1), 10);
});

// ---------- Merkez üssü ----------
const tam = (st, m) => kayitUret(st, m).map(s => {
  // Yuvarlamasız kayıt: tam doğruluk testi için
  const d = Math.hypot(m.x - s.x, m.y - s.y);
  return { ...s, p: d / VP, s: d / VS };
});
kontrol('3 istasyon, gürültüsüz: merkez tam bulunur', () => {
  const r = merkezBul(tam(ORNEK_IST.slice(0, 3), ORNEK_MERKEZ));
  yakin(r.x, ORNEK_MERKEZ.x, 1e-4); yakin(r.y, ORNEK_MERKEZ.y, 1e-4); yakin(r.rms, 0, 1e-6);
  assert.equal(r.ayna, null);
});
kontrol('4 istasyon, gürültüsüz: merkez ve oluş zamanı tam bulunur', () => {
  const st = tam(ORNEK_IST, ORNEK_MERKEZ).map(s => ({ ...s, p: s.p + 12, s: s.s + 12 }));
  const r = merkezBul(st);
  yakin(r.x, 142, 1e-4); yakin(r.y, 163, 1e-4); yakin(r.olus, 12, 1e-6);
});
kontrol('2 istasyon yetmez', () => assert.equal(merkezBul(ORNEK_IST.slice(0, 2).map(s => ({ ...s, p: 10, s: 15 }))).yeterli, false));
kontrol('S, P’den önceyse o istasyon sayılmaz', () => {
  const st = tam(ORNEK_IST, ORNEK_MERKEZ); st[3] = { ...st[3], s: st[3].p - 1 };
  assert.equal(merkezBul(st).kullanilan, 3);
});
kontrol('Doğru üzerindeki istasyonlarda ayna çözüm uyarısı', () => {
  const st = [{ ad: 'a', x: 0, y: 0 }, { ad: 'b', x: 100, y: 0 }, { ad: 'c', x: 200, y: 0 }];
  const r = merkezBul(tam(st, { x: 80, y: 60 }));
  assert.equal(r.dogrusal, true);
  assert.ok(r.ayna);
  // İki çözüm: (80, 60) ve aynası (80, −60)
  const ikisi = [[r.x, r.y], [r.ayna.x, r.ayna.y]].map(([x, y]) => Math.round(y));
  assert.deepEqual(ikisi.sort((a, b) => a - b), [-60, 60]);
});
kontrol('Doğrusallık ölçüsü', () => {
  assert.equal(dogrusalMi(ORNEK_IST), false);
  assert.equal(dogrusalMi([{ x: 0, y: 0 }, { x: 50, y: 0.1 }, { x: 100, y: 0 }]), true);
});
kontrol('300 rastgele deprem, gürültüsüz: ağın içindeki her merkez 0,01 km içinde', () => {
  const r = rastgele(5);
  for (let k = 0; k < 300; k++) {
    const m = { x: 60 + r() * 180, y: 70 + r() * 190 };
    const c = merkezBul(tam(ORNEK_IST, m));
    yakin(Math.hypot(c.x - m.x, c.y - m.y), 0, 0.01, `deprem ${k}`);
  }
});
kontrol('300 rastgele deprem, ±0,1 sn okuma hatası: ortalama sapma 1,5 km’den az, en kötüsü 4 km’den az', () => {
  const r = rastgele(9);
  let top = 0, enKotu = 0;
  for (let k = 0; k < 300; k++) {
    const m = { x: 60 + r() * 180, y: 70 + r() * 190 };
    const c = merkezBul(kayitUret(ORNEK_IST, m, { gurultu: 0.1, tohum: k + 1 }));
    const h = Math.hypot(c.x - m.x, c.y - m.y);
    top += h; enKotu = Math.max(enKotu, h);
  }
  assert.ok(top / 300 < 1.5, `ortalama ${top / 300}`);
  assert.ok(enKotu < 4, `en kötü ${enKotu}`);
  console.log(`  (±0,1 sn hatayla ortalama sapma ${(top / 300).toFixed(2).replace('.', ',')} km, en kötü ${enKotu.toFixed(1).replace('.', ',')} km)`);
});

// ---------- Örnek ----------
kontrol('Örnek: merkez gerçeğe 2 km’den yakın, büyüklük 4,6', () => {
  const r = merkezBul(ornekKayit());
  assert.ok(Math.hypot(r.x - 142, r.y - 163) < 2);
  yakin(r.ml, 4.6, 0.05);
  assert.equal(r.ayna, null);
});

console.log(`${sayac} kontrol geçti.`);

// index.html tek dosya ve kaynaklarla güncel mi (çift tıklayınca çalışsın diye)
{
  const { uret } = await import('./yap.mjs');
  const { readFileSync } = await import('node:fs');
  const h = readFileSync(new URL('index.html', import.meta.url), 'utf8');
  if (h !== await uret()) throw new Error('index.html eski: node yap.mjs çalıştır');
  if (/<script[^>]+src=/.test(h) || /href="style\.css"/.test(h)) throw new Error('index.html ayrı dosya yüklüyor');
  console.log('index.html tek dosya ve güncel.');
}
