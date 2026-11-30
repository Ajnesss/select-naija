"""One-off evidence fetch for the identity and language audit (manual workflow only).
- Full description, tags and uploader-declared language for the identity candidates.
- Uploader-declared language plus language-related lines/tags for every catalogue film upload.
- 64-bit difference hashes of YouTube's automatic frames (25/50/75% of the video) and the
  custom thumbnail for the identity candidates. Only hashes are stored, never images.
Never prints the API key."""
import io, json, os, re, sys, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageStat

KEY = os.environ['YOUTUBE_API_KEY']
ident = [l.strip() for l in open('research/identity/video-ids.txt') if l.strip()]
titles = json.load(open('data/youtube.json'))['titles']
lang_ids = sorted({p['videoId'] for t in titles if t['type'] == 'movie' for p in t.get('parts', []) if p.get('videoId')})
want = sorted(set(ident) | set(lang_ids))
LANG = re.compile(r'(igbo|yoruba|hausa|pidgin|benin|edo|esan|urhobo|ibibio|efik|english|subtitle|language)', re.I)

def get(url):
    with urllib.request.urlopen(url, timeout=30) as r: return r.read()

meta, units = {}, 0
for i in range(0, len(want), 50):
    ids = want[i:i+50]
    q = urllib.parse.urlencode({'part': 'snippet', 'id': ','.join(ids), 'key': KEY, 'maxResults': 50})
    try: data = json.loads(get('https://www.googleapis.com/youtube/v3/videos?' + q)); units += 1
    except Exception as e: print('api error at batch', i // 50, type(e).__name__); break
    for it in data.get('items', []):
        s = it['snippet']; vid = it['id']
        rec = {'audio': s.get('defaultAudioLanguage'), 'meta': s.get('defaultLanguage')}
        d = s.get('description', ''); tags = s.get('tags', [])
        if vid in ident:
            rec.update(description=d, tags=tags, title=s.get('title'), published=s.get('publishedAt'))
        else:
            rec['langLines'] = [l.strip()[:200] for l in d.splitlines() if LANG.search(l)][:6]
            rec['langTags'] = [t for t in tags if LANG.search(t)][:10]
        meta[vid] = rec
print('metadata for', len(meta), 'videos in', units, 'API calls')

def dhash(img):
    g = img.convert('L').resize((9, 8), Image.LANCZOS); px = list(g.getdata()); bits = 0
    for r in range(8):
        for c in range(8): bits = (bits << 1) | (px[r*9+c] > px[r*9+c+1])
    return format(bits, '016x')

def frames(vid):
    out = {}
    for name in ('hq1', 'hq2', 'hq3', 'hqdefault'):
        try:
            img = Image.open(io.BytesIO(get(f'https://i.ytimg.com/vi/{vid}/{name}.jpg')))
            w, h = img.size; img = img.crop((0, int(h*0.125), w, int(h*0.875)))  # drop letterbox bars
            out[name] = {'h': dhash(img), 'sd': round(ImageStat.Stat(img.convert('L')).stddev[0], 1)}
        except Exception: out[name] = None
    return vid, out

with ThreadPoolExecutor(16) as ex: hashes = dict(ex.map(frames, ident))
print('frame hashes for', sum(1 for v in hashes.values() if v and v.get('hq2')), 'of', len(ident))
json.dump({'meta': meta, 'hashes': hashes}, open('research/identity/evidence.json', 'w'), separators=(',', ':'))
