"""One-off (manual workflow): evidence for the same-channel alternate uploads (research/identity/alternate-pairs.json).
YouTube Data API videos.list (snippet: full description, tags, publish time) at 1 unit per 50 videos, and a hash
of each upload's custom thumbnail (the poster the channel chose). Only text metadata and hashes are stored."""
import io, json, os, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageStat
KEY = os.environ['YOUTUBE_API_KEY']
pairs = json.load(open('research/identity/alternate-pairs.json'))
ids = sorted({p['primary'] for p in pairs} | {p['alternate'] for p in pairs})
def get(url):
    with urllib.request.urlopen(url, timeout=30) as r: return r.read()
meta, units = {}, 0
for i in range(0, len(ids), 50):
    q = urllib.parse.urlencode({'part': 'snippet', 'id': ','.join(ids[i:i+50]), 'key': KEY, 'maxResults': 50})
    try: data = json.loads(get('https://www.googleapis.com/youtube/v3/videos?' + q)); units += 1
    except Exception as e: print('api error batch', i // 50, type(e).__name__); break
    for it in data.get('items', []):
        s = it['snippet']; meta[it['id']] = {'title': s.get('title'), 'description': s.get('description', '')[:3000], 'tags': s.get('tags', [])[:40], 'published': s.get('publishedAt')}
def dhash(img):
    g = img.convert('L').resize((9, 8), Image.LANCZOS); px = list(g.getdata()); bits = 0
    for r in range(8):
        for c in range(8): bits = (bits << 1) | (px[r*9+c] > px[r*9+c+1])
    return format(bits, '016x')
def trim(img):
    g = img.convert('L'); box = g.point(lambda p: 255 if p > 24 else 0).getbbox()
    if box and (box[2]-box[0]) > 0.4*img.size[0] and (box[3]-box[1]) > 0.4*img.size[1]: img = img.crop(box)
    return img
def poster(v):
    try:
        img = trim(Image.open(io.BytesIO(get(f'https://i.ytimg.com/vi/{v}/hqdefault.jpg'))))
        return v, [dhash(img), round(ImageStat.Stat(img.convert('L')).stddev[0], 1)]
    except Exception: return v, None
with ThreadPoolExecutor(16) as ex: posters = dict(ex.map(poster, ids))
print('metadata', len(meta), 'of', len(ids), 'in', units, 'API units | posters', sum(1 for x in posters.values() if x))
json.dump({'meta': meta, 'posters': posters}, open('research/identity/alternate-evidence.json', 'w'), separators=(',', ':'))
