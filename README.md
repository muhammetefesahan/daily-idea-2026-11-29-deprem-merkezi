# 🌐 Deprem Merkezi

![Deprem Merkezi bilgisayarda](ekran.png)

![Deprem Merkezi telefonda](ekran-telefon.png)

Aklıma bu geldi: deprem olunca haberlerde birkaç dakika içinde "merkez üssü şurası, büyüklüğü şu" deniyor. Bunu nasıl bu kadar çabuk biliyorlar? Temeli okulda anlatılan basit bir fikir. Önce hızlı P dalgası, ardından yavaş S dalgası gelir; aradaki süre depremin ne kadar uzakta olduğunu söyler. Üç istasyonun uzaklığından üç çember çizersin, kesiştikleri yer merkezdir. Ben bunu adım adım gösteren öğretici bir araç yaptım.

> Bu bir öğrenme aracıdır. Gerçek bir deprem uyarısı ya da resmî bir ölçüm değildir; gerçek bilgi için yetkili kurumları takip etmek gerekir.

## Ben nasıl kullanıyorum?

1. `index.html` dosyasına çift tıklıyorum; sayfa tarayıcıda açılıyor, sunucu gerekmiyor. (Adres çubuğundaki adresin sonuna `?ornek` eklersem 300 × 300 km'lik uydurma bir bölgede, dört istasyonlu bir deprem açılıyor.)
2. **İstasyonlar** tablosuna her istasyonun yerini (km), P ve S dalgasının varış saniyesini ve sismograftaki en büyük genliği yazıyorum.
3. Üstte merkez üssü, yerel büyüklük (ML), depremin oluş zamanı ve çemberlerin birbirine ne kadar uyduğu çıkıyor.
4. **Harita** her istasyonun uzaklık çemberini, bulunan merkezi (yıldız) ve gerçek yeri (×) gösteriyor.
5. **Kendin dene:** haritaya tıklayınca o noktada bir deprem olmuş gibi istasyon kayıtlarını üretiyor. Büyüklüğü ve okuma hatasını kaydırıcıyla değiştirip hesabın gerçeği ne kadar bulduğuna bakıyorum.
6. **Kayıtlar** her istasyon için temsilî bir sismogram çiziyor; P ve S varışları işaretli. Altındaki tabloda S−P süresi, uzaklık, istasyon başına büyüklük ve her çemberin merkezden ne kadar saptığı var.
7. **Büyüklük ne demek?** kısmı bu depremi bir büyüklük küçüğü ve büyükleriyle genlik ve enerji olarak karşılaştırıyor.

## Ben içeride ne yaptım?

- **Tek dosya:** `index.html` her şeyin içine gömülü olduğu tek bir dosya, çift tıklayınca açılsın diye (tarayıcılar dosyadan açılan sayfada ayrı JavaScript modül dosyasını yüklemiyor). Sayfanın iskeleti `sayfa.html`'de, stiller `style.css`'te, kod `core.mjs` ve `app.mjs`'te; `node yap.mjs` bunları birleştirip `index.html`'i üretiyor. Kaynaklardan birini değiştirirsem `node yap.mjs`'i yeniden çalıştırıyorum.
- `core.mjs` bütün hesabı yapıyor, `app.mjs` sadece ekranı çiziyor.
- **Uzaklık:** S dalgası d/Vs, P dalgası d/Vp saniyede gelir. Aradaki fark Δt = d/Vs − d/Vp olduğundan d = Δt · Vp·Vs / (Vp − Vs). Kabuk için Vp = 6 km/sn ve Vs = 3,5 km/sn alınca her saniyelik fark **8,4 km** ediyor.
- **Merkez üssü:**
  - Ölçümler biraz hatalı olduğu için çemberler tek noktada kesişmez. Ben her istasyon için "bu noktaya uzaklık − ölçülen uzaklık" farkının karelerinin toplamını en küçük yapan noktayı arıyorum.
  - Önce 81 × 81'lik kaba bir ızgara tarıyorum. Sonra en iyi 40 noktadan Gauss–Newton yöntemiyle inceltiyorum.
  - Birbirinden uzak ama neredeyse aynı iyilikte ikinci bir çözüm varsa onu "öteki olası yer" diye gösteriyorum. Bu, özellikle istasyonlar bir doğru üzerindeyken olur: çemberler doğrunun iki yanında simetrik iki noktada kesişir.
- **Oluş zamanı:** her istasyonda P varışından yol süresini (uzaklık / Vp) çıkarıp ortalamasını alıyorum.
- **Yerel büyüklük:** Richter'in yerel büyüklüğü için Lillie'nin nomogram denklemini kullanıyorum: ML = log10(A) + 3·log10(8·Δt) − 2,92. Burada A, Wood-Anderson sismografındaki genlik (mm), Δt ise S−P süresi. İstasyonların ortalamasını alıyorum.
- **Büyüklük farkı:** bir büyüklük fark, genliği 10 kat, enerjiyi yaklaşık 10^1,5 ≈ 32 kat değiştiriyor (Gutenberg–Richter enerji bağıntısı).
- **Kendin dene:** gerçek noktadan her istasyona uzaklığı hesaplayıp P ve S zamanlarını üretiyorum. Seçilen okuma hatası kadar rastgele bir sapma ekleyip saniyenin onda birine yuvarlıyorum. Genliği de seçilen büyüklükten geriye doğru hesaplıyorum.

## Ben neyi sınadım?

Ben `node test.mjs` komutunu çalıştırdım. **15 kontrol** geçti.

- **Uzaklık:** 10 saniyelik S−P farkı 84 km; 84 km'de S dalgası P'den tam 10 saniye sonra geliyor.
- **Büyüklük:** büyüklük denklemi ile genlik denklemi birbirini tutuyor. Genlik 10 kat artınca büyüklük tam 1 artıyor. Enerji 1 büyüklükte yaklaşık 32 kat, 2 büyüklükte 1000 kat.
- **Gürültüsüz kayıtlar:**
  - 3 istasyonla da 4 istasyonla da merkez ve oluş zamanı tam bulunuyor.
  - 300 rastgele depremde merkez her seferinde gerçeğe 0,01 km'den yakın.
- **±0,1 saniye okuma hatası:** 300 rastgele depremde ortalama sapma **0,8 km**, en kötüsü 2 km. Bu mantıklı, çünkü 0,1 saniye zaten 0,84 km eder.
- **Zor durumlar:**
  - 2 istasyon yetmediğini söylüyor.
  - S'si P'den önce yazılmış bir istasyonu hesaba katmıyor.
  - Bir doğru üzerindeki 3 istasyonda iki olası yeri, (80, 60) ve aynası (80, −60), birlikte buluyor ve uyarıyor.
- **Örnek:** merkez gerçeğe 1 km yakın, büyüklük 4,6.

Ben uygulamayı tarayıcıda da açtım:

- Haritaya tıklayıp deprem üretmeyi denedim.
- Okuma hatasını ±0,5 saniyeye çıkarınca sapmanın 0,7 km'den 4,5 km'ye büyüdüğünü gördüm.
- Büyüklüğü 6,2 yapınca sonucun 6,2 çıktığını gördüm.
- İstasyonları bir doğruya dizince "iki olası yer" uyarısının çıktığını gördüm.
- Yanlış değerin kırmızı olmasını ve isimdeki özel karakterlerin güvenle gösterilmesini de denedim.

Denerken bulduklarım:

- **"−0,0 sn":** oluş zamanı çok küçük bir eksi değer olunca yuvarlandıktan sonra "−0,0" yazıyordu. Önce yuvarlayıp sonra işaret koyan küçük bir fonksiyon yazdım.
- **Test eşiği gevşekti:** okuma hatası testinde önce "ortalama 3 km'den az" demiştim. Sonuç 0,8 km çıkınca eşiği 1,5 km'ye çektim ki test bir şeyi gerçekten yakalasın.

Telefon boyutunda (375 piksel) sayfa yana taşmıyor; istasyon tablosu dar ekranda kendi içinde kayıyor.

Benim sınırlarım var:

- **Derinliği yok sayıyorum:** gerçek depremler birkaç ile yüzlerce km derinde olur; ben merkez üssünü yüzeyde arıyorum.
- **Dünya düz kabul ediliyor:** birkaç yüz km'lik bir bölge için kabul edilebilir, daha uzak mesafelerde değil.
- **Hızlar sabit:** dalga hızları her yerde aynı sayılıyor; gerçek kabukta katmanlara göre değişir.
- **Sismogramlar temsilî:** P ve S'nin yerini göstermek için çizilmiş uydurma salınımlar; gerçek kayıt değiller.
- **Büyüklük formülü yaklaşık:** yerel büyüklük denklemi Güney Kaliforniya için kurulmuş bir yaklaşımdır. Büyük depremler için bugün moment büyüklüğü (Mw) kullanılır.
- Örnekteki istasyonlar ve deprem uydurma.

## Ben bunları nereden öğrendim?

- P ve S dalgaları, S−P süresinden uzaklık ve üç istasyonla merkez bulma: genel sismoloji ders kitapları; örneğin Seth Stein ve Michael Wysession, *An Introduction to Seismology, Earthquakes, and Earth Structure*, 2003.
- Yerel büyüklük: Charles F. Richter, "An instrumental earthquake magnitude scale", *Bulletin of the Seismological Society of America* 25(1), 1935. Nomogram denklemi ML = log10 A + 3 log10(8Δt) − 2,92: Lillie'nin *Whole Earth Geophysics* (1999) kitabındaki biçimi.
- Enerji ve büyüklük: Beno Gutenberg ve Charles F. Richter'in enerji–büyüklük bağıntısı (log E = 1,5 M + 4,8).
- Gauss–Newton yöntemi: doğrusal olmayan en küçük kareler için standart sayısal yöntem.

## Ben bugünün kaynaklarına nasıl baktım?

Ben 29 Kasım 2026 saat 00.33 Türkiye vaktinde [Trends24 dünya listesine](https://trends24.in/) baktım. İlk sırada bir Amerikan futbolu oyuncusunun adı vardı. Beşinci sırada `#Earthquake` (deprem) etiketini gördüm. Benim fikrim buradan çıktı. Hangi depremden söz edildiğini bilmiyorum ve projede gerçek bir depremi anlatmıyorum. Bu liste üçüncü taraf bir anlık görünümdür; bütün günün kesin en çok konuşulan konusu demem.

Ben aynı anda [GitHub Trending günlük listesine](https://github.com/trending?since=daily) baktım. Gördüğüm 16 repo arasında ilk sıradaki repo "bugün 1.372 yıldız" almıştı. Projeme zorla eklemedim. Bu liste bütün GitHub'ın kesin sıralaması değildir.

Ben [Reddit r/popular Top/Today listesine](https://www.reddit.com/r/popular/top/?t=day) de bakmak istedim ama ulaşamadım. 00.33'te denedim; Reddit boş liste döndürdü. Bu yüzden bugün Reddit'in ilk sırasını yazamıyorum.

Ben bu projeyi MIT lisansı ile paylaşıyorum.
