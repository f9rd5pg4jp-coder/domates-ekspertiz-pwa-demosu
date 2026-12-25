"""ONNX ağırlıklarını float16 saklar."""
import numpy as np, onnx
from onnx import helper as h, numpy_helper as nh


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
