# Domates Ekspertiz (demo 0.3.2)

Serada domates alım ekspertizi için Türkçe, çevrimdışı çalışan telefon uygulaması (PWA). Sunucu gerekmez; bütün veriler telefonda kalır.

## 1. Yayınlama (bir kez)

Telefonda kamera, çevrimdışı çalışma ve lisans için **https** adres şarttır. `app/` klasörü düz statik sitedir; herhangi bir barındırmaya konabilir (Netlify, Cloudflare Pages, GitHub Pages, kendi alan adınız).

**GitHub Pages:** Depoda *Settings → Pages → Source: GitHub Actions* seçin, sonra *Actions → GitHub Pages yayını → Run workflow*. Bundan sonra `main`e her gönderim testlerden geçerse kendiliğinden yayınlanır. Yalnızca `app/` klasörü yayınlanır.

Adres: https://f9rd5pg4jp-coder.github.io/domates-ekspertiz-pwa-demosu/

Gizli depoda Pages, ücretli GitHub planı ister; ücretsiz planda deponun herkese açık olması gerekir. Her iki durumda da site adresi herkese açıktır.

**Adresi sonradan değiştirmeyin.** Kayıtlar ve lisans, adrese bağlıdır.

Bilgisayarda denemek için (Node 18+): `npm start` → http://localhost:8080

## 2. Telefona kurma

1. Adresi iPhone'da **Safari**, Android'de **Chrome** ile açın.
2. iPhone: Paylaş → *Ana Ekrana Ekle*. Android: ⋮ → *Uygulamayı yükle*.
3. Uygulamayı **ana ekrandaki simgeden** açın. (iPhone'da Safari ile ana ekran uygulamasının verileri ayrıdır; lisansı da orada etkinleştirin.)
4. *Kodu gönder* ile cihaz kodunu size göndersin; siz lisans anahtarını gönderin; yapıştırıp etkinleştirsin.
5. *Modeli indir* (yaklaşık 43 MB, bir kez). Ana ekranda **"✓ İnternetsiz kullanıma hazır"** yazısını görün.
6. Seraya gitmeden uçak modunda bir kez açıp deneyin.

Önerilen: iOS 16.4 veya üstü, güncel Android Chrome.

## 3. Lisans verme

`https://adresiniz/yonetici.html` sayfasını açın, özel anahtarınızı (`gizli/ozel-anahtar.txt`), kişinin adını ve cihaz kodunu girin. Bitiş tarihi boşsa lisans süresizdir. Komutla: `node araclar/lisans.mjs ver "Ad Soyad" AB12-CD34-EF56-GH78`

Özel anahtarı yedekleyin, kimseyle paylaşmayın, siteye yüklemeyin. Kaybolursa yeni lisans veremezsiniz; eskiler çalışmaya devam eder.

**Nasıl çalışır:** Telefon, dışa aktarılamayan bir anahtar üretir; cihaz kodu bunun özetidir. Lisans bu koda dijital imzayla bağlanır ve her açılışta internetsiz doğrulanır.

**Sınırları:**
- Lisans metni başka telefonda çalışmaz. Ancak web uygulamasının kodu telefona iner; bilgili biri kontrolü koddan çıkarabilir. Yüzde yüz koruma yoktur.
- Sunucu olmadığı için verilmiş lisans uzaktan iptal edilemez.
- Uygulama silinirse, tarayıcı verisi temizlenirse veya telefon değişirse cihaz kodu değişir; yeni lisans gerekir. Kayıtlar yalnızca yedekten döner.
- Süreli lisansta telefonun saati esas alınır.

## 4. İnternet gerekenler

İlk kurulum, model indirme, güncelleme ve PDF'i WhatsApp/e-posta ile gönderme. Geri kalan her şey çevrimdışıdır. Bulut eşitleme yoktur; **Ayarlar → Yedek al** ile düzenli yedek alın. Yedek dosyası şifresizdir.

## 5. Hesap yöntemi

- Toplam kg = bitki × bitki başına meyve × meyve ağırlığı. Uygun kg = toplam × hasada uygun oran. Satılabilir = uygun − fire.
- Tonaj girdileri iki yoldan gelir: **Elle gir** veya **Fotoğraftan**. Fotoğraftan kipinde uygulama tek bitki fotoğraflarındaki domatesleri sayar, uzman arkada görünmeyenleri yazar; yazılmayan bitkilere aynı oran uygulanır. Toplam bitki sayısını her zaman uzman girer (veya sıra × sıradaki bitki).
- Fotoğraftan ağırlık yalnızca referans ölçü varsa hesaplanır: 0,97 g/cm³ × elipsoit hacmi. Gerçek tartımla doğrulanmamıştır. Hasada uygun oran olgunluktan, fire yalnızca görünen çürük şüphesinden gelir; uzman hepsini değiştirebilir.
- Alım = ödenen kg × **tek fiyat**. Varsayılan ödenen kg, tartılan (fire dahil) kilodur; "Fire düşülmüş" seçilebilir.
- Net kâr = satılabilir kg × satış fiyatı − alım − giderler.
- Azami fiyat = (gelir − giderler − hedef kâr) ÷ ödenen kg. Hedef % ise maliyet üzerindendir.
- Düşük/yüksek senaryoda yalnızca miktar değişir (varsayılan ±%20).

## 6. Test ve güncelleme

`npm test` birim testleri; `npm run test:e2e` telefon öykünmesiyle tam akış (Playwright gerekir; `gizli/` anahtarı olmalı; çevrimdışı bölümde sunucuyu kapatır).

`app/` içinde bir dosya değişince yayından önce **`npm run surum`** çalıştırın; yoksa telefonlar yeni sürümü görmez.

Model doğruluğu ve eksikleri: [MODEL-KARTI.md](MODEL-KARTI.md)

## 7. Üçüncü taraf lisansları — ticari kullanımdan önce okuyun

- Analiz modeli **AGPL-3.0**. Uygulamayı verdiğiniz kişiye kaynak kodunu da sunmanız gerekir; bu proje bu yüzden AGPL-3.0 işaretlidir. Kapalı kaynak satış için Ultralytics ticari lisansı veya başka bir model gerekir.
- Yaprak modeli PlantDoc (CC BY 4.0) ve PlantVillage (CC BY-SA 3.0) fotoğraflarıyla eğitildi; kaynak gösterin.
- Modelin eğitim verisinde, asıl lisansı **ticari kullanıma kapalı** (CC BY-NC-SA) LaboroTomato fotoğrafları bulduk; model yazarı veriyi CC BY 4.0 olarak yayımlamış. Ticari kullanımdan önce hukuki görüş alın veya kendi fotoğraflarınızla eğitilmiş modele geçin.
- ONNX Runtime Web (MIT), jsPDF (MIT), Fira Sans (OFL).
