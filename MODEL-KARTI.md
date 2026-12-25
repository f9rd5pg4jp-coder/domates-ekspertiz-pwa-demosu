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

## Yapamadıkları

- **Çatlak ve leke otomatik bulunmaz.** Eğitilmiş model yok; uzman fotoğrafta elle işaretler.
- Yaprak ve gövde fotoğrafları analiz edilmez, yalnızca saklanır.
- Kapanmış domatesler sayılmaz. Bulanık arka plandakiler kaçabilir.
- "Fotoğraftan" tonaj, gerçek hasatla **karşılaştırılmadı**. Arkada kalanlar yazılmazsa düşük, komşu bitkiler kutulanırsa yüksek çıkar. Ağırlık formülü de tartımla doğrulanmadı.

## Sonraki adım

Arkadaşınızın çektiği 200–300 sera fotoğrafı etiketlenirse hem doğruluk gerçek koşulda ölçülür hem de çatlak/leke modeli eğitilebilir.
