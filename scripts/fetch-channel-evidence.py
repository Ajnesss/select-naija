"""One-off (manual workflow): identity evidence for every upload (20+ min) of the channels in env EVIDENCE_CHANNELS.
Automatic frames hq1/hq2/hq3 (black bars trimmed), the custom thumbnail, and via the YouTube Data API (1 unit per 50
videos) the full description and tags. Only hashes and text metadata are stored. Output: env EVIDENCE_OUT."""
import io, json, os, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageStat
KEY = os.environ['YOUTUBE_API_KEY']
names = [n.strip() for n in os.environ.get('EVIDENCE_CHANNELS', 'Nigerian Movies Plus').split(',')]
out = os.environ.get('EVIDENCE_OUT', 'research/identity/nmp-evidence.json')
videos = json.load(open('data/youtube-videos.json'))
ids = [v['id'] for c in videos.values() if c['title'] in names for v in c['videos'] if not v.get('private') and (v.get('duration') or 0) >= 1200]
def get(url):
    with urllib.request.urlopen(url, timeout=30) as r: return r.read()
def dhash(img):
    g = img.convert('L').resize((9, 8), Image.LANCZOS); px = list(g.getdata()); bits = 0
    for r in range(8):
        for c in range(8): bits = (bits << 1) | (px[r*9+c] > px[r*9+c+1])
    return format(bits, '016x')
def trim(img):
    g = img.convert('L'); box = g.point(lambda p: 255 if p > 24 else 0).getbbox()
    if box and (box[2]-box[0]) > 0.4*img.size[0] and (box[3]-box[1]) > 0.4*img.size[1]: img = img.crop(box)
    return img
def h(img): img = trim(img); return [dhash(img), round(ImageStat.Stat(img.convert('L')).stddev[0], 1)]
def images(v):
    o = {}
    for name in ('hq1', 'hq2', 'hq3', 'hqdefault'):
        try: o[name] = h(Image.open(io.BytesIO(get(f'https://i.ytimg.com/vi/{v}/{name}.jpg'))))
        except Exception: o[name] = None
    return v, o
with ThreadPoolExecutor(20) as ex: img = dict(ex.map(images, ids))
meta, units = {}, 0
for i in range(0, len(ids), 50):
    q = urllib.parse.urlencode({'part': 'snippet', 'id': ','.join(ids[i:i+50]), 'key': KEY, 'maxResults': 50})
    try: data = json.loads(get('https://www.googleapis.com/youtube/v3/videos?' + q)); units += 1
    except Exception as e: print('api error batch', i // 50, type(e).__name__); break
    for it in data.get('items', []):
        s = it['snippet']; meta[it['id']] = {'title': s.get('title'), 'description': s.get('description', '')[:2000], 'tags': s.get('tags', [])[:30], 'published': s.get('publishedAt')}
print('uploads', len(ids), '| frames', sum(1 for x in img.values() if x.get('hq2')), '| posters', sum(1 for x in img.values() if x.get('hqdefault')), '| metadata', len(meta), 'in', units, 'API units')
json.dump({'images': img, 'meta': meta}, open(out, 'w'), separators=(',', ':'))
