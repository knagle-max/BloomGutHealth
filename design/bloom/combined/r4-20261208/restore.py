#!/usr/bin/env python3
"""Recover exact reference archive from the repository; no external access."""
import hashlib, json, pathlib, sys, zipfile
root = pathlib.Path(__file__).resolve().parent
m = json.loads((root / "MANIFEST.json").read_text())
data = bytearray()
for part in m["parts"]:
    b = (root / part["file"]).read_bytes()
    assert len(b) == part["bytes"], part["file"]
    assert hashlib.sha1(f"blob {len(b)}\0".encode() + b).hexdigest() == part["gitBlobSha"], part["file"]
    data.extend(b)
assert len(data) == m["bytes"]
assert hashlib.sha256(data).hexdigest() == m["sha256"]
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/bloom-design-r4").resolve()
out.mkdir(parents=True, exist_ok=True)
archive = out / m["archive"]
archive.write_bytes(data)
with zipfile.ZipFile(archive) as z:
    assert len(z.infolist()) == m["entries"]
    assert z.testzip() is None
    for info in z.infolist():
        target = (out / "reference" / info.filename).resolve()
        assert target.is_relative_to(out / "reference")
    z.extractall(out / "reference")
print(f"Verified exact archive: {archive}; open {out / 'reference/index.html'}")
