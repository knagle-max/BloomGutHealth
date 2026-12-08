"""Copy the exact pinned artwork from a local Bloom repository checkout. No repo writes."""
from pathlib import Path
import sys, hashlib, shutil
if len(sys.argv)!=2: raise SystemExit("Usage: python import-anatomy.py /path/to/BloomGutHealth")
repo=Path(sys.argv[1]); p=Path(__file__).resolve().parent
expected={
 "design/bloom/anatomy/presentation-20261126/front-athlete.svg":("98531e4b5bdebf697730e3eb5454fd5372257f34","canonical-front-athlete.svg"),
 "design/bloom/anatomy/presentation-20261126/back-athlete.svg":("feea9cfa4931b48eeadaea730fb116b598916540","canonical-back-athlete.svg"),
 "design/bloom/anatomy/stages-1-3/assets/body-front.png":("7ba28105a96c96de7c288112e20340dc27445881","canonical-body-front.png"),
 "design/bloom/anatomy/stages-1-3/assets/body-back.png":("5182cd662e64b2c14b0b70e43cc8006676a0eacf","canonical-body-back.png"),
}
for rel,(sha,name) in expected.items():
 b=(repo/rel).read_bytes(); actual=hashlib.sha1(("blob %d\0"%len(b)).encode()+b).hexdigest()
 if actual!=sha: raise SystemExit(f"Mismatch: {rel} expected {sha}, got {actual}; no files copied")
for rel,(sha,name) in expected.items(): shutil.copyfile(repo/rel,p/"assets"/name)
h=p/"index.html"; s=h.read_text().replace("const canonicalAnatomyAvailable=false;","const canonicalAnatomyAvailable=true;").replace("const canonicalPainAvailable=false;","const canonicalPainAvailable=true;"); h.write_text(s)
print("Verified and copied four exact presentation sources. Re-render; existing app hit geometry and clinical/activation holds remain separate.")
