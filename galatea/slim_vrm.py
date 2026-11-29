# 网页用的 VRM 瘦身：只重编码贴图（最长边 ≤ MAX，没有透明就转 JPEG），网格、骨骼、表情、VRM 扩展原样保留。
# 用法：python3 slim_vrm.py in.vrm out.vrm [max=1024]
import json, struct, sys, io
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
MAX = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
b = open(src, 'rb').read()
jl = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20 + jl])
binoff = 20 + jl + 8
bin_ = b[binoff:binoff + struct.unpack('<I', b[20 + jl:24 + jl])[0]]
bvs = j['bufferViews']
newdata = {}
for img in j.get('images', []):
    if 'bufferView' not in img: continue
    v = bvs[img['bufferView']]
    raw = bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    im = Image.open(io.BytesIO(raw)); im.load()
    has_alpha = im.mode in ('RGBA', 'LA', 'P') and im.convert('RGBA').getextrema()[3][0] < 250
    if max(im.size) > MAX: im.thumbnail((MAX, MAX), Image.LANCZOS)
    out = io.BytesIO()
    if has_alpha: im.convert('RGBA').save(out, 'PNG', optimize=True); img['mimeType'] = 'image/png'
    else: im.convert('RGB').save(out, 'JPEG', quality=86, optimize=True); img['mimeType'] = 'image/jpeg'
    new = out.getvalue()
    newdata[img['bufferView']] = new if len(new) < len(raw) else raw
    if len(new) >= len(raw): img['mimeType'] = img.get('mimeType')
# 重新排 BIN：每个 bufferView 按 4 字节对齐依次写入
out = bytearray()
for i, v in enumerate(bvs):
    data = newdata.get(i) or bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    while len(out) % 4: out.append(0)
    v['byteOffset'] = len(out); v['byteLength'] = len(data); out += data
while len(out) % 4: out.append(0)
j['buffers'] = [{'byteLength': len(out)}]
js = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode()
while len(js) % 4: js += b' '
glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out)
open(dst, 'wb').write(glb)
print(f'{src.split("/")[-1]}: {len(b)/1e6:.1f} MB -> {len(glb)/1e6:.1f} MB')
