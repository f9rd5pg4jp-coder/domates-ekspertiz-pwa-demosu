"""Yaprak sınıflandırıcısı (leke / renk / saglikli) eğitimi ve ONNX dönüşümü.
python yaprak_egit.py <veri klasörü> <çıktı.onnx>
Veri: <veri>/{train,val,test}/{leke,renk,saglikli}/*.jpg, en uzun kenar 320 px yaprak kırpmaları.
  PlantDoc (CC BY 4.0) kutuları: early blight, septoria, bacterial spot, late blight, mold -> leke; mosaic, yellow virus -> renk;
  tomato leaf ve diğer sağlıklı türler (biber, soya, ahududu, çilek, şeftali, kiraz, yaban mersini, elma, üzüm; tür başına 90) -> saglikli.
  PlantVillage (CC BY-SA 3.0) raw/color domates yaprakları seyreltilerek; aynı yaprağın fotoğrafları (leaf-map.json) testten ayrılır.
Not: Yayımlanan ağırlık önce yalnızca PlantDoc ile 12 dönem, ardından birleşik veriyle 12 dönem (lr0=0.0005) eğitildi.
"""
import sys
import torch, onnx
from ultralytics import YOLO
from cevir_ortak import kucult

m = YOLO("yolo26n-cls.pt")
m.train(data=sys.argv[1], epochs=24, imgsz=224, batch=32, device="cpu", scale=0.6, degrees=30, flipud=0.5, hsv_h=0.01, hsv_s=0.3, hsv_v=0.4, erasing=0.1, dropout=0.2, optimizer="AdamW", lr0=0.0007, seed=1)
m = YOLO(str(m.trainer.best))
assert list(m.names.values()) == ["leke", "renk", "saglikli"]


class Cikti(torch.nn.Module):
    def __init__(self, n):
        super().__init__()
        self.n = n

    def forward(self, x):
        y = self.n(x)
        return y[0] if isinstance(y, (tuple, list)) else y


torch.onnx.export(Cikti(m.model.eval().float()), torch.rand(1, 3, 224, 224), "_y.onnx", input_names=["x"], output_names=["p"], opset_version=17, dynamo=False)
kucult(onnx.load("_y.onnx"), sys.argv[2])
