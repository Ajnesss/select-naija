"""One-off (manual workflow): frame hashes for the uploads in legacy same-name merges.
YouTube: automatic frames hq1/hq2/hq3 (25/50/75%). Dailymotion: the public filmstrip (a sprite of evenly spaced
frames, no key needed); for each of 25/50/75% the nearest frame and its two neighbours are hashed, because the
two platforms do not cut frames at exactly the same moment. Only hashes are stored, never images."""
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
def h(img): return [dhash(img), round(ImageStat.Stat(img.convert('L')).stddev[0], 1)]
def yt(v):
    out = {}
    for name in ('hq1', 'hq2', 'hq3'):
        try:
            img = Image.open(io.BytesIO(get(f'https://i.ytimg.com/vi/{v}/{name}.jpg'))); w, hh = img.size
            out[name] = h(img.crop((0, int(hh*0.125), w, int(hh*0.875))))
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
        frames = {}
        for pos, name in ((0.25, 'hq1'), (0.5, 'hq2'), (0.75, 'hq3')):
            k = round(pos * 100); cand = []
            for j in (k - 1, k, k + 1):
                if 0 <= j < 100:
                    r, c = divmod(j, cols); cand.append(h(img.crop((c*fw, r*fh, (c+1)*fw, (r+1)*fh))))
            frames[name] = cand
        return v, {'duration': m.get('duration'), 'sprite': [W, H], 'frames': frames}
    except Exception as e: return v, {'duration': m.get('duration'), 'frames': None, 'error': type(e).__name__}
with ThreadPoolExecutor(8) as ex: res['dailymotion'] = dict(ex.map(dmf, dm))
print('youtube hashed', sum(1 for x in res['youtube'].values() if x.get('hq2')), 'of', len(ids['youtube']),
      '| dailymotion metadata', len(meta), 'filmstrips', sum(1 for x in res['dailymotion'].values() if x.get('frames')), 'of', len(dm), '| notes', res['notes'][:3])
sizes = {}
for x in res['dailymotion'].values():
    if x.get('sprite'): sizes[str(x['sprite'])] = sizes.get(str(x['sprite']), 0) + 1
print('sprite sizes', sizes)
json.dump(res, open('research/identity/legacy-frames.json', 'w'), separators=(',', ':'))
