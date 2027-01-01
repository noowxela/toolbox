"""Shrinks the IS-Net weights for download: python pack.py isnet-general-use.onnx out.onnx

Each large float32 weight is stored as int8 with one scale per output channel and expanded
back to float32 when the session loads, so inference itself still runs in float32.
Needs: pip install onnx numpy
"""
import sys

import numpy as np
import onnx
from onnx import helper, numpy_helper

source, target = sys.argv[1:3]
model = onnx.load(source)
graph = model.graph
expand, stored = [], []
for tensor in graph.initializer:
    weight = numpy_helper.to_array(tensor)
    if weight.dtype != np.float32 or weight.ndim < 2 or weight.size <= 2000:
        stored.append(tensor)
        continue
    scale = np.abs(weight).max(axis=tuple(range(1, weight.ndim)), keepdims=True) / 127
    scale[scale == 0] = 1
    name = tensor.name
    stored.append(numpy_helper.from_array(np.round(weight / scale).astype(np.int8), f"{name}_q"))
    stored.append(numpy_helper.from_array(scale.astype(np.float32), f"{name}_s"))
    expand.append(helper.make_node("Cast", [f"{name}_q"], [f"{name}_f"], to=onnx.TensorProto.FLOAT))
    expand.append(helper.make_node("Mul", [f"{name}_f", f"{name}_s"], [name]))

nodes = list(graph.node)
del graph.node[:]
graph.node.extend(expand + nodes)
del graph.initializer[:]
graph.initializer.extend(stored)
# Only the first output is the final mask. The rest are training side outputs.
mask = graph.output[0]
del graph.output[:]
graph.output.append(mask)
onnx.save(model, target)
