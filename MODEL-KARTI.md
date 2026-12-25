# Fotoğraf analizi: ne yapar, ne kadar doğru, neyi yapamaz

| Aşama | Yöntem |
|---|---|
| Domates bulma | YOLO26s, tek sınıf (telefonda ONNX Runtime WASM) |
| Olgunluk | YOLO26s sınıflandırıcı (yeşil / yarı olgun / kırmızı). "Yarı olgun", ölçülen renk payıyla *dönmeye başlamış* ve *turuncu* diye ayrılır |
| Çürük şüphesi | Aynı sınıflandırıcı + ikinci kontrol |
| Renk oranı | Domates yüzeyindeki piksellerin HSV sınıflaması |
| Boyut | Kutu boyutu: referans varsa yaklaşık mm, yoksa fotoğraf içi göreli sınıf |

Ağırlıklar: [ParsaVictor/tomato-ripeness-detection](https://github.com/ParsaVictor/tomato-ripeness-detection) v1.0.0.

## Bizim ölçümümüz

Sera görüntüleri: LaboroTomato. Bu setteki 804 fotoğrafın 563'ünün modelin eğitim havuzunda olduğunu dosya adlarından saptadık ve **çıkardık**; kalan 241 fotoğrafla ölçtük.

| Ölçüm | Sonuç |
|---|---|
| Tespit, 241 fotoğraf / 2.711 domates (hızlı mod, eşik 0,25) | kesinlik %89, yakalama %85, fotoğraf başına ortalama 1,6 adet sapma |
| Tespit, detaylı mod (241 fotoğraf, eşik 0,40–0,50; uygulama 0,45 kullanır) | kesinlik %88–91, yakalama %91–89 |
| Olgunluk (3 sınıf, etiketli kutularda) | %94 |
| Sağlam domatese yanlış "çürük" | 1 / 2.711 |
| Çürük domatesi yakalama (modelin kendi test seti) | 39 / 47 (%83) |
| Uygulamadaki JS/WASM kodu, 60 fotoğraf, hızlı mod | kesinlik %88, yakalama %85 |

**Ölçümün sınırları.** Bu 241 fotoğraf eğitimdekilerle aynı seradan; Türkiye'deki bir serada sonuç daha düşük olabilir. Çürük ölçümü sera fotoğrafı değildir. "Dönmeye başlamış / turuncu" ayrımı ve mm ölçümü, etiketli veriyle **doğrulanmadı**.

## Leke analizi (deneme aşamasında)

**Yaprak:** YOLO26n sınıflandırıcı; sınıflar leke, renk (sararma/kıvrılma), sağlıklı. Biz eğittik: [PlantDoc](https://github.com/pratikkayal/PlantDoc-Object-Detection-Dataset) (CC BY 4.0) ve [PlantVillage](https://github.com/spMohanty/PlantVillage-Dataset) (CC BY-SA 3.0). Betik: `model-araclari/yaprak_egit.py`. Fotoğraf örtüşen karelere bölünür; karelerin en az üçte biri sorunluysa uyarı verilir.

| Uygulamadaki kodla ölçüm | Uyarı verilen |
|---|---|
| PlantDoc, lekeli yaprak (gerçek çekim) | 41 / 44 |
| PlantDoc, sararma/kıvrılma | 10 / 14 |
| PlantDoc, sağlıklı yaprak (yanlış alarm) | 1 / 8 |
| PlantVillage, düz zeminde lekeli / sararan / sağlıklı | 140 / 143 · 40 / 40 · 0 / 39 |
| Seranın uzaktan çekilmiş, yaprak etiketi olmayan fotoğrafları (LaboroTomato) | 12 / 45 |

Bu fotoğraflar eğitimde yoktu, ama eşik onlara bakılarak seçildi; sonuç biraz iyimserdir. 8 sağlıklı fotoğraf yanlış alarm oranı için çok azdır.

**Domates yüzeyi:** Eğitilmiş model değil, renk kuralıdır (`app/js/leke.js`): çevresinden koyu ve soluk, derli toplu bölge. Etiketli gerçek leke verisi bulunamadığından **gerçek lekeyi bulma oranı ölçülemedi**. Sera fotoğraflarına boyanan yapay lekelerin %92–94'ü bulundu; dokunulmamış domateslerde yanlış alarm %1,5 (ayar seti) ve %3,4 (ayrı set, 9 / 264). 60 pikselden küçük domatese bakılmaz.

## Yapamadıkları

- **Çatlak otomatik bulunmaz**; uzman fotoğrafta elle işaretler. Gövde fotoğrafları yalnızca saklanır.
- Yaprak hastalığının **adını söylemez**; yalnızca leke veya renk/kıvrılma belirtisi der.
- Kapanmış domatesler sayılmaz. Bulanık arka plandakiler kaçabilir.
- "Fotoğraftan" tonaj, gerçek hasatla **karşılaştırılmadı**. Arkada kalanlar yazılmazsa düşük, komşu bitkiler kutulanırsa yüksek çıkar. Ağırlık formülü de tartımla doğrulanmadı.

## Sonraki adım

Arkadaşınızın çektiği 200–300 sera fotoğrafı etiketlenirse hem doğruluk gerçek koşulda ölçülür hem de çatlak modeli eğitilebilir, leke analizi iyileştirilebilir.
