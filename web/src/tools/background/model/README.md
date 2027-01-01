# IS-Net general use

- Model: IS-Net by Xuebin Qin et al., https://github.com/xuebinqin/DIS, Apache-2.0 (see `LICENSE`).
- Source file: `isnet-general-use.onnx`, the ONNX export in https://github.com/danielgatis/rembg/releases/tag/v0.0.0 (SHA-256 `60920e99c45464f2ba57bee2ad08c919a52bbf852739e96947fbb4358c0d964a`).
- Changed here: `pack.py` stores the weights as int8 and drops the training side outputs, 179 MB to 47 MB. Inference still runs in float32.
- Input: 1×3×1024×1024 RGB, divided by the image maximum, minus 0.5. Output: a 1024×1024 mask, stretched to 0–1.

Before swapping the model, check the licence of the weights. Several popular ones, such as BRIA RMBG, do not allow free commercial use.
