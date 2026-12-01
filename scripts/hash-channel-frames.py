"""One-off: difference hashes of YouTube's automatic frames (25/50/75%) for every stored upload
of the named channels (env HASH_CHANNELS, comma-separated). No API calls; only hashes are stored."""
import io, json, os, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageStat
# Channels: HASH_CHANNELS, else the workflow's "channels" input (EVIDENCE_CHANNELS). Candidate channels not yet approved
# are read from the research inventory (research/out/inventory.json) as well as the stored upload lists.
names = [n.strip() for n in (os.environ.get('HASH_CHANNELS') or os.environ.get('EVIDENCE_CHANNELS') or 'AFOREVO STAGE,AFOREVO MAX TV').split(',')]
videos = json.load(open('data/youtube-videos.json'))
if os.path.exists('research/out/inventory.json'):
    for k, c in json.load(open('research/out/inventory.json')).items(): videos.setdefault(k, c)
# "ids:<file>" instead of channel names: hash exactly the video IDs listed in that JSON file (research candidates).
if names and names[0].startswith('ids:'):
    want = set(json.load(open(names[0][4:])))
    todo = [(c['title'], v['id'], v['duration']) for c in videos.values() for v in c['videos'] if v['id'] in want]
else:
    todo = [(c['title'], v['id'], v['duration']) for c in videos.values() if c['title'].strip() in names for v in c['videos']
        if not v.get('private') and v.get('status', 'published') == 'published' and (v.get('duration') or 0) >= 1200]
def dhash(img):
    g = img.convert('L').resize((9, 8), Image.LANCZOS); px = list(g.getdata()); bits = 0
    for r in range(8):
        for c in range(8): bits = (bits << 1) | (px[r*9+c] > px[r*9+c+1])
    return format(bits, '016x')
def one(item):
    ch, vid, dur = item; out = {'channel': ch, 'duration': dur}
    for name in ('hq1', 'hq2', 'hq3'):
        try:
            with urllib.request.urlopen(f'https://i.ytimg.com/vi/{vid}/{name}.jpg', timeout=20) as r: img = Image.open(io.BytesIO(r.read()))
            w, h = img.size; img = img.crop((0, int(h*0.125), w, int(h*0.875)))
            out[name] = [dhash(img), round(ImageStat.Stat(img.convert('L')).stddev[0], 1)]
        except Exception: out[name] = None
    return vid, out
with ThreadPoolExecutor(24) as ex: res = dict(ex.map(one, todo))
print('hashed', sum(1 for v in res.values() if v.get('hq2')), 'of', len(todo))
json.dump(res, open(os.environ.get('EVIDENCE_OUT') or 'research/identity/channel-frames.json', 'w'), separators=(',', ':'))
