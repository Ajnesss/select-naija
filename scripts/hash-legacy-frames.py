"""One-off (manual workflow): frame hashes for the uploads in legacy same-name merges.
YouTube: automatic frames hq1/hq2/hq3 (25/50/75%). Dailymotion: the public filmstrip (a sprite of evenly spaced
frames, no key needed); for each of 25/50/75% the nearest frame and its two neighbours are hashed, because the
two platforms do not cut frames at exactly the same moment. Only hashes are stored, never images. v2: black bars trimmed on both platforms; all 100 filmstrip cells kept."""
import io, json, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageStat
ids = json.load(open('research/identity/legacy-video-ids.json'))
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'select-naija-audit'}), timeout=30) as r: return r.read()
def dhash(img):
    g = img.convert('L').resize((9, 8), Image.LANCZOS); px = list(g.getdata()); bits = 0
    for r in range(8):
        for c in range(8): bits = (bits << 1) | (px[r*9+c] > px[r*9+c+1])
    return format(bits, '016x')
def trim(img):
    """Cut black bars (letterbox or pillarbox) so both platforms hash the same picture area."""
    g = img.convert('L'); box = g.point(lambda p: 255 if p > 24 else 0).getbbox()
    if box and (box[2] - box[0]) > 0.4 * img.size[0] and (box[3] - box[1]) > 0.4 * img.size[1]: img = img.crop(box)
    return img
def h(img): img = trim(img); return [dhash(img), round(ImageStat.Stat(img.convert('L')).stddev[0], 1)]
def yt(v):
    out = {}
    for name in ('hq1', 'hq2', 'hq3'):
        try:
            img = Image.open(io.BytesIO(get(f'https://i.ytimg.com/vi/{v}/{name}.jpg'))); w, hh = img.size
            out[name] = h(img)
        except Exception: out[name] = None
    return v, out
res = {'youtube': {}, 'dailymotion': {}, 'notes': []}
with ThreadPoolExecutor(16) as ex: res['youtube'] = dict(ex.map(yt, ids['youtube']))
meta = {}
dm = ids['dailymotion']
for i in range(0, len(dm), 100):
    q = urllib.parse.urlencode({'ids': ','.join(dm[i:i+100]), 'fields': 'id,duration,filmstrip_60_url', 'limit': 100})
    try: data = json.loads(get('https://api.dailymotion.com/videos?' + q)); meta.update({x['id']: x for x in data.get('list', [])})
    except Exception as e: res['notes'].append(f'dailymotion api batch {i//100}: {type(e).__name__}')
def dmf(v):
    m = meta.get(v)
    if not m or not m.get('filmstrip_60_url'): return v, {'duration': (m or {}).get('duration'), 'frames': None}
    try:
        img = Image.open(io.BytesIO(get(m['filmstrip_60_url']))); W, H = img.size
        cols = 10; rows = 10; fw, fh = W // cols, H // rows
        cells = []
        for j in range(100):
            r, c = divmod(j, cols); cells.append(h(img.crop((c*fw, r*fh, (c+1)*fw, (r+1)*fh))))
        frames = {name: cells[max(0, round(pos*100)-1):round(pos*100)+2] for pos, name in ((0.25, 'hq1'), (0.5, 'hq2'), (0.75, 'hq3'))}
        return v, {'duration': m.get('duration'), 'sprite': [W, H], 'frames': frames, 'cells': cells}
    except Exception as e: return v, {'duration': m.get('duration'), 'frames': None, 'error': type(e).__name__}
with ThreadPoolExecutor(8) as ex: res['dailymotion'] = dict(ex.map(dmf, dm))
print('youtube hashed', sum(1 for x in res['youtube'].values() if x.get('hq2')), 'of', len(ids['youtube']),
      '| dailymotion metadata', len(meta), 'filmstrips', sum(1 for x in res['dailymotion'].values() if x.get('frames')), 'of', len(dm), '| notes', res['notes'][:3])
sizes = {}
for x in res['dailymotion'].values():
    if x.get('sprite'): sizes[str(x['sprite'])] = sizes.get(str(x['sprite']), 0) + 1
print('sprite sizes', sizes)
json.dump(res, open('research/identity/legacy-frames.json', 'w'), separators=(',', ':'))
