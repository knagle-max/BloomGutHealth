#!/usr/bin/env python3
"""Validate exact embedded source bytes and protected paths; no external access."""
import base64, hashlib, json, pathlib, re
root = pathlib.Path(__file__).resolve().parent
repo = root.parents[3]
manifest = json.loads((root/'ANATOMY-SOURCES.json').read_text())
def blob(b):
    return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
native = (root/'index.html').read_bytes()
assert blob(native) == manifest['repositoryAnatomyBlob']
assert blob((root/'index-tested-local.html').read_bytes()) == manifest['testedLocalBlob']
match = re.search(r'const anatomyData=(\{.*?\});\n',native.decode('utf-8'))
assert match
payload = json.loads(match.group(1))
assert len(payload['geometry']['front'])+len(payload['geometry']['back'])==44
assert len({r['id'] for v in payload['geometry'].values() for r in v})==44
for source in manifest['anatomySources']:
    key=source['key']
    data=(repo/source['path']).read_bytes()
    assert blob(data)==source['gitBlob'], source['path']
    if key in payload['art']:
        assert base64.b64decode(payload['art'][key].split(',',1)[1])==data
    elif key=='geometry':
        assert payload['geometry']==json.loads(data)['views']
    elif key in ('front','back'):
        assert payload['locations'][key]==json.loads(data)
    elif key=='crosswalk':
        assert {r['id'] for v in payload['geometry'].values() for r in v}=={r['svg_path_id'] for r in json.loads(data)['svg_path_bindings']}
print('Verified native HTML, tested fallback, six exact art sources, 44 protected source paths and exact symptom geography.')
