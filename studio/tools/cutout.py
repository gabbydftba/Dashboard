"""Takes the background off every picture in studio/designs and saves the result in studio/cutouts.
GitHub runs this by itself after each upload (.github/workflows/studio-cutouts.yml).

  python3 studio/tools/cutout.py MODEL.onnx

A file is left alone (background kept) when its name contains the word "keep", or when it is already see-through.
Pictures on one flat colour are cut by colour, which keeps lettering and logos sharp. Everything else goes to the AI model
(IS-Net, Apache 2.0 licence). Files that haven't changed are skipped. Deleting a design deletes its cut-out."""
import hashlib, json, os, re, sys
import numpy as np, cv2
from PIL import Image, ImageCms, ImageOps
import io
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SRC, OUT, LIST = (os.path.join(ROOT, x) for x in ('designs', 'cutouts', 'designs.json'))
THUMB = os.path.join(ROOT, 'thumbs')   # small copies so the pages load fast
VERSION, SIDE = '1', 1400          # raise VERSION to redo every picture
KINDS = ('.png', '.jpg', '.jpeg', '.webp', '.heic', '.heif', '.gif', '.avif', '.tif', '.tiff', '.bmp', '.pdf')
Image.MAX_IMAGE_PIXELS = 300_000_000
try:
    import pillow_heif; pillow_heif.register_heif_opener()
except ImportError: pass

def load(path):
    if path.lower().endswith('.pdf'):
        import pypdfium2
        page = pypdfium2.PdfDocument(path)[0]
        return page.render(scale=2000 / max(page.get_size())).to_pil().convert('RGBA')
    im = Image.open(path); icc = im.info.get('icc_profile'); im = ImageOps.exif_transpose(im)
    if icc and im.mode in ('RGB', 'RGBA'):
        try:
            a = im.getchannel('A') if im.mode == 'RGBA' else None
            im = ImageCms.profileToProfile(im.convert('RGB'), ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile('sRGB'), outputMode='RGB')
            if a: im.putalpha(a)
        except Exception: pass
    im = im.convert('RGBA'); im.thumbnail((2400, 2400), Image.LANCZOS)
    return im

class Model:
    def __init__(s, path): s.path, s.net = path, None
    def mask(s, rgb):
        if s.net is None:
            import onnxruntime as ort
            o = ort.SessionOptions(); o.enable_cpu_mem_arena = False; o.enable_mem_pattern = False      # slower, but fits in far less memory
            s.net = ort.InferenceSession(s.path, o, providers=['CPUExecutionProvider'])
        x = cv2.resize(rgb, (1024, 1024), interpolation=cv2.INTER_AREA if max(rgb.shape) > 1024 else cv2.INTER_LINEAR).astype(np.float32) / 255
        isnet = len(s.net.get_outputs()) > 1        # IS-Net and BiRefNet want their pictures prepared differently
        x = (x - .5) if isnet else (x - [.485, .456, .406]) / [.229, .224, .225]
        y = s.net.run(None, {s.net.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0, 0]
        y = (y - y.min()) / max(1e-6, y.max() - y.min()) if isnet else 1 / (1 + np.exp(-y))
        return cv2.resize(y.astype(np.float32), (rgb.shape[1], rgb.shape[0]), interpolation=cv2.INTER_CUBIC).clip(0, 1)

def guided(guide, a, r, eps=1e-4):
    """follows the real edges of the picture instead of the soft edge of the mask"""
    g = cv2.cvtColor(guide, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255; f = lambda x: cv2.boxFilter(x, -1, (r, r))
    mg, ma = f(g), f(a); k = (f(g * a) - mg * ma) / (f(g * g) - mg * mg + eps)
    return (f(k) * g + f(ma - k * mg)).clip(0, 1)

def clean_edges(rgb, a):
    """the old background tints soft edges, so take edge colours from just inside the shape"""
    solid = (a > .96).astype(np.uint8)
    if solid.sum() < 50: return rgb
    _, lab = cv2.distanceTransformWithLabels(1 - solid, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(solid); idx = np.zeros(lab.max() + 1, np.int64); idx[lab[ys, xs]] = np.arange(len(ys))
    near = rgb[ys[idx[lab]], xs[idx[lab]]].astype(np.float32); near = cv2.GaussianBlur(near, (0, 0), 1.2)
    w = np.clip((.96 - a) / .5, 0, 1)[..., None]
    return (rgb * (1 - w) + near * w).clip(0, 255).astype(np.uint8)

def flat(rgb, model):
    """one flat colour behind everything: cut by colour. Returns None if the edge of the picture isn't one colour"""
    h, w = rgb.shape[:2]; b = max(2, min(h, w) // 120)
    lab = cv2.cvtColor(rgb.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)
    edge = np.concatenate([lab[:b].reshape(-1, 3), lab[-b:].reshape(-1, 3), lab[:, :b].reshape(-1, 3), lab[:, -b:].reshape(-1, 3)])
    bg = np.median(edge, 0)
    if (np.linalg.norm(edge - bg, axis=1) < 7).mean() < .9: return None
    d = np.linalg.norm(lab - bg, axis=2); near = (d < 9).astype(np.uint8)
    n, parts = cv2.connectedComponents(near, connectivity=4)
    rim = np.unique(np.concatenate([parts[0], parts[-1], parts[:, 0], parts[:, -1]])); out = np.isin(parts, rim[rim > 0]) & (near > 0)
    # closed-in patches of the same colour: the hole in an O should go, a white shirt should stay. The model decides
    size = np.bincount(parts.ravel(), minlength=n); holes = [i for i in range(1, n) if i not in rim and size[i] > 12]
    if holes:
        m = model.mask(rgb); keep = np.bincount(parts.ravel(), m.ravel(), n) / np.maximum(size, 1)
        out |= np.isin(parts, [i for i in holes if keep[i] < .5])
    if not .02 < 1 - out.mean() < .985: return None
    # soft edge: how far each edge pixel has moved from the background colour
    zone = cv2.dilate(out.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    reach = cv2.dilate(d, np.ones((5, 5), np.uint8)); a = np.where(out, 0, 1).astype(np.float32)
    ring = zone & ~out; a[ring] = np.clip(d[ring] / np.maximum(reach[ring], 1), 0, 1)
    return a

def cut(im, name, model):
    """returns (picture, True if the background came off)"""
    px = np.array(im); rgb, a = px[..., :3], px[..., 3].astype(np.float32) / 255
    if (a < .98).mean() > .02: how = 'clear'
    elif re.search(r'(?<![a-z])keep(?![a-z])', name.lower()): return im, False
    else:
        a = flat(rgb, model); how = 'flat'
        if a is None:
            m = model.mask(rgb); how = 'ai'; r = max(5, max(rgb.shape) // 160) | 1
            soft = guided(rgb, m, r); edge = cv2.dilate(m, np.ones((r, r))) - cv2.erode(m, np.ones((r, r)))
            a = np.where(edge > .1, soft * .6 + m * .4, m); a = np.clip((a - .08) / .84, 0, 1)
            # drop stray specks far smaller than the main shape
            n, parts, st, _ = cv2.connectedComponentsWithStats((a > .3).astype(np.uint8)); big = st[1:, 4].max() if n > 1 else 0
            for i in range(1, n):
                if st[i, 4] < big * .004: a[parts == i] = 0
            sure = ((m > .9) | (m < .1)).mean()
            if not .03 < (a > .5).mean() < .93 or sure < .7: return im, False      # nothing clear to cut out: leave it whole
        rgb = clean_edges(rgb, a)
    ys, xs = np.nonzero(a > .04)
    if len(ys) == 0: return im, False
    y0, y1, x0, x1 = max(ys.min() - 2, 0), ys.max() + 3, max(xs.min() - 2, 0), xs.max() + 3
    print('   ', how); return Image.fromarray(np.dstack([rgb, (a * 255).round().astype(np.uint8)])[y0:y1, x0:x1], 'RGBA'), True

def main(model):
    os.makedirs(OUT, exist_ok=True); model = Model(model)
    try: old = {x['from']: x for x in json.load(open(LIST))['designs']}
    except Exception: old = {}
    # pictures can sit right in designs/ or in a folder inside it; a folder is a named drop
    files = sorted((os.path.relpath(os.path.join(d, f), SRC) for d, _, fs in os.walk(SRC) for f in fs if f.lower().endswith(KINDS)),
                   key=lambda f: [int(t) if t.isdigit() else t.lower() for t in re.split(r'(\d+)', f)])
    import datetime; today = datetime.date.today().isoformat()
    def drop(f): return os.path.dirname(f) or old.get(f, {}).get('drop') or today
    done, bad = [], []
    for f in files:
        raw = open(os.path.join(SRC, f), 'rb').read(); tag = hashlib.sha1(VERSION.encode() + f.encode() + raw).hexdigest()[:10]
        if old.get(f, {}).get('id') == tag and os.path.exists(os.path.join(OUT, old[f]['file'])): done.append(dict(old[f], drop=drop(f))); continue
        print(f)
        try: im, off = cut(load(os.path.join(SRC, f)), f, model)
        except Exception as e: print('    could not read:', e); bad.append(f); continue
        im.thumbnail((SIDE, SIDE), Image.LANCZOS); out = tag + '.webp'; im.save(os.path.join(OUT, out), quality=88, alpha_quality=95, method=6)
        done.append({'id': tag, 'from': f, 'file': out, 'w': im.width, 'h': im.height, 'cut': off, 'drop': drop(f)})
    # new uploads go on the end, so the collage doesn't reshuffle
    rank = {k: i for i, k in enumerate(old)}; done.sort(key=lambda x: rank.get(x['from'], 1e9))
    os.makedirs(THUMB, exist_ok=True)
    for x in done:
        t = os.path.join(THUMB, x['file'])
        if not os.path.exists(t):
            im = Image.open(os.path.join(OUT, x['file'])); im.thumbnail((640, 640), Image.LANCZOS); im.save(t, quality=82, alpha_quality=90, method=6)
    for f in os.listdir(THUMB):
        if f.endswith('.webp') and f not in {x['file'] for x in done}: os.remove(os.path.join(THUMB, f))
    for f in os.listdir(OUT):
        if f.endswith('.webp') and f not in {x['file'] for x in done}: os.remove(os.path.join(OUT, f))
    json.dump({'designs': done, 'unread': bad}, open(LIST, 'w'), indent=1); print(len(done), 'designs,', len(bad), 'unreadable')

if __name__ == '__main__': main(sys.argv[1])
