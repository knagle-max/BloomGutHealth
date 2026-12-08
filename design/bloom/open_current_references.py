#!/usr/bin/env python3
"""Assemble exact design references outside the checkout; standard library only."""
import hashlib, html, json, pathlib, shutil, subprocess, sys
root = pathlib.Path(__file__).resolve().parent
repo = root.parents[1]
out = pathlib.Path(sys.argv[1] if len(sys.argv)>1 else "/tmp/bloom-design-current").resolve()
if out == repo or repo in out.parents:
    raise SystemExit("Choose a new output directory outside the repository.")
if out.exists() and (not out.is_dir() or any(out.iterdir())):
    raise SystemExit("Choose a new or empty output directory; existing review files are not overwritten.")
subprocess.run([sys.executable,str(root/"combined/r4-20261208/restore.py"),str(out)],check=True)
athlete=root/"athlete-connected/r7-20261208"
profile=root/"profile-settings/r8-20261208"
subprocess.run([sys.executable,str(athlete/"verify_reference.py")],check=True)
assert hashlib.sha256((profile/"index.html").read_bytes()).hexdigest()==json.loads((profile/"QA.json").read_text())["html_sha256"]
ref=out/"reference"
for source, dest in [(athlete/"index.html","athlete-connected/index.html"),(profile/"index.html","profile-settings/index.html")]:
    target=ref/dest
    assert not target.exists(), target
    target.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(source,target)
    assert source.read_bytes()==target.read_bytes()
links=[
("Today R3","wave1/everyday/index.html?screen=today&theme=light"),
("Food Journal R1","food-journal/Food-Journal-interactive.html"),
("My Biology R3","wave1/everyday/index.html?screen=biology&theme=light"),
("Explore R6","explore/index.html"),
("Progress R5","progress/index.html"),
("Athlete Home R3","wave1/athlete/Athlete-R3-interactive.html"),
("Athlete Connected R7 — native art","athlete-connected/index.html?collection=1"),
("Food Discovery & Capture / Cookbook R5.3","food-workspace/index.html"),
("Supplement Intelligence R5.4","supplements/index.html"),
("Biological Detail R5.3 — interim","biology-detail/index.html"),
("Meal Planning R6","meal-planning/index.html"),
("Profile & Settings R8","profile-settings/index.html"),
("Original R4 collection","index.html")]
for title,url in links:
    assert (ref/url.split("?")[0]).is_file(),url
items="".join('<li><a href="'+html.escape(url,quote=True)+'">'+html.escape(title)+'</a></li>' for title,url in links)
(ref/"current.html").write_text('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bloom design references</title><style>body{font:1rem/1.6 system-ui;background:#F8F9F3;color:#182C24;max-width:48rem;margin:auto;padding:1.5rem}a{color:#246B50;display:block;padding:.65rem 0}a:focus-visible{outline:3px solid currentColor}li{border-bottom:1px solid #dce6dc}</style><h1>Bloom — current design references</h1><p>Review only. Synthetic data; not the application. Read the repository implementation handoff. Intelligence is a specification, not a separate screen.</p><ul>'+items+'</ul></html>',encoding="utf-8")
print("Open "+str(ref/"current.html"))
