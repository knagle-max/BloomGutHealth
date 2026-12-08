from playwright.sync_api import sync_playwright
from pathlib import Path
import json,base64,mimetypes,re
html=Path(__file__).with_name("index.html").read_text()
assets={f.name:"data:"+mimetypes.guess_type(f.name)[0]+";base64,"+base64.b64encode(f.read_bytes()).decode() for f in Path(__file__).with_name("assets").iterdir() if f.is_file()}
def load(page,query):
 content=html.replace("new URLSearchParams(location.search)","new URLSearchParams("+json.dumps(query)+")").replace("const A='assets/';","const A='assets/';")
 content=content.replace("document.getElementById('app').innerHTML=header+", "document.getElementById('app').innerHTML=header+")
 content=content.replace("let prior;", "const ASSETS="+json.dumps(assets)+";document.querySelectorAll('img,source').forEach(el=>{for(const attr of ['src','srcset']){const val=el.getAttribute(attr);if(val?.startsWith('assets/'))el.setAttribute(attr,ASSETS[val.slice(7)])}});let prior;")
 page.set_content(content,wait_until='load')
P=Path(__file__).parent
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for screen in ['biology','today']:
  for v in [2]:
   for theme in ['light','dark']:
    for width in [390,1440]:
     for state in ['populated']+(['partial','empty'] if width==390 else []):
      page=browser.new_page(viewport={'width':width,'height':844 if width==390 else 1000},device_scale_factor=1)
      url='http://127.0.0.1:8765/index.html'+f'?screen={screen}&v={v}&theme={theme}&state={state}'
      load(page,url.split('?')[1]);page.evaluate('document.fonts.ready');page.wait_for_timeout(80)
      name=f'{screen}-v{v}-{theme}-{width}-{state}.png'; page.screenshot(path=str(P/'frames'/name)); page.add_style_tag(content='@media(max-width:991px){.bottomnav{position:static}.page{padding-bottom:24px}}'); page.screenshot(path=str(P/'frames'/name.replace('.png','-full.png')),full_page=True)
      results.append({'file':name,'width':width,'height':page.evaluate('document.documentElement.scrollHeight'),'overflow':page.evaluate('document.documentElement.scrollWidth>innerWidth'),'images':page.evaluate('Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)')});page.close()
 for width in [320,768]:
  for screen in ['biology','today']:
   for v in [2]:
    for theme in ['light','dark']:
     page=browser.new_page(viewport={'width':width,'height':844},device_scale_factor=1);load(page,f'screen={screen}&v={v}&theme={theme}');page.screenshot(path=str(P/'frames'/f'{screen}-v{v}-{theme}-{width}-compact-check.png'));results.append({'test':f'{screen}-v{v}-{theme}-{width}','overflow':page.evaluate('document.documentElement.scrollWidth>innerWidth'),'images':page.evaluate('Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)')});page.close()
 browser.close()
(P/'render-results.json').write_text(json.dumps(results,indent=2));print(len(results),'checks',sum(bool(x['overflow']) for x in results),'overflow',sum(not x['images'] for x in results),'missing images')
