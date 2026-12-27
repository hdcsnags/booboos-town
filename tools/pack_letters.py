"""Make a private letter pack for Dad's Mailbox: one file with the photos, clips and words inside.

    python tools/pack_letters.py        # family/letters.json -> family/family.letters.json

Send family/family.letters.json privately (never commit it: family/ is git-ignored). On her device:
open the game, hold the gear, "Add family letters", and pick the file.
Each letter: id, planet (Mars, Pluto or Saturn), text (a list of sentences), and any of these file
names from family/: photo, audio (your own voice reading it), video (your message), intro (a Booboo clip).
"""
import base64, json, mimetypes, sys
from pathlib import Path

DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / 'family'
pack = json.loads((DIR / 'letters.json').read_text(encoding='utf8'))
ids = [l['id'] for l in pack['letters']]
if len(ids) != len(set(ids)):
    sys.exit('Every letter needs its own id.')
mimetypes.add_type('audio/mp4', '.m4a')
for l in pack['letters']:
    if l['planet'] not in ('Mars', 'Pluto', 'Saturn'):
        sys.exit(f"{l['id']}: planet must be Mars, Pluto or Saturn")
    for k in ('photo', 'audio', 'video', 'intro'):
        if l.get(k):
            f = DIR / l[k]
            l[k] = f'data:{mimetypes.guess_type(f.name)[0]};base64,' + base64.b64encode(f.read_bytes()).decode()
pack['app'] = 'booboos-town-letters'
out = DIR / 'family.letters.json'
out.write_text(json.dumps(pack, ensure_ascii=False), encoding='utf8')
print(f'{out}: {len(ids)} letters, {out.stat().st_size / 1e6:.1f} MB')
