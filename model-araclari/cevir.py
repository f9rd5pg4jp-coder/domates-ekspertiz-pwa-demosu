"""Ultralytics ağırlıklarını uygulamanın kullandığı ONNX dosyalarına çevirir.
Kaynak: https://github.com/ParsaVictor/tomato-ripeness-detection/releases (weights.zip, AGPL-3.0)
pip install ultralytics albumentations onnx onnxslim onnxruntime
python cevir.py <weights klasörü> <çıktı klasörü>
Ağırlıklar dosyada float16 saklanır, çalışırken float32'ye açılır (boyut yarıya iner, hız aynı).
"""
import json, os, sys
import numpy as np, onnx, torch
from onnx import helper as h, numpy_helper as nh
from ultralytics import YOLO

W, C = sys.argv[1], sys.argv[2]
os.makedirs(C, exist_ok=True)


def kucult(m, yol):
    g, yeni, tut = m.graph, [], []
    for t in list(g.initializer):
        if t.data_type == 1 and np.prod(t.dims) > 64:
            tut.append(nh.from_array(nh.to_array(t).astype(np.float16), t.name + "_f16"))
            yeni.append(h.make_node("Cast", [t.name + "_f16"], [t.name], to=1))
        else:
            tut.append(t)
    eski = list(g.node)
    del g.initializer[:], g.node[:]
    g.initializer.extend(tut)
    g.node.extend(yeni + eski)
    onnx.checker.check_model(m)
    onnx.save(m, yol)


class Olgunluk(torch.nn.Module):
    """Olasılıklar + çürük ikinci kontrolü için 512 boyutlu gömme."""

    def __init__(self, m):
        super().__init__()
        self.b, self.h = m.model[:-1], m.model[-1]

    def forward(self, x):
        x = self.b(x)
        return self.h.linear(self.h.pool(self.h.conv(x)).flatten(1)).softmax(1), x.mean((2, 3))


yol = YOLO(f"{W}/detector_yolo26s_best.pt").export(format="onnx", imgsz=640, simplify=True, opset=17, device="cpu")
kucult(onnx.load(yol), f"{C}/domates-tespit.onnx")
c = YOLO(f"{W}/ripeness_yolo26s-cls_best.pt")
assert list(c.names.values()) == ["half_ripe", "raw", "ripe", "rotten"]
torch.onnx.export(Olgunluk(c.model.float().eval().fuse()).eval(), torch.rand(1, 3, 160, 160), f"{C}/_o.onnx", input_names=["x"], output_names=["p", "e"], opset_version=17, dynamo=False)
kucult(onnx.load(f"{C}/_o.onnx"), f"{C}/olgunluk.onnx")
os.remove(f"{C}/_o.onnx")
z = np.load(f"{W}/rotten_check.npz")
json.dump({"coef": [round(float(v), 6) for v in z["coef"]], "b": float(z["intercept"])}, open(f"{C}/curuk-kontrol.json", "w"))
