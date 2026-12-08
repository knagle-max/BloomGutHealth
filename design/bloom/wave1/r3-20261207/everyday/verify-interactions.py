from playwright.sync_api import sync_playwright
from pathlib import Path
import json,base64,mimetypes
P=Path(__file__).parent
html=(P/'index.html').read_text()
assets={f.name:'data:'+mimetypes.guess_type(f.name)[0]+';base64,'+base64.b64encode(f.read_bytes()).decode() for f in (P/'assets').iterdir() if f.is_file()}
def load(page,query):
 c=html.replace('new URLSearchParams(location.search)','new URLSearchParams('+json.dumps(query)+')')
 c=c.replace('let prior;', 'const ASSETS='+json.dumps(assets)+";document.querySelectorAll('img,source').forEach(el=>{for(const attr of ['src','srcset']){const val=el.getAttribute(attr);if(val?.startsWith('assets/'))el.setAttribute(attr,ASSETS[val.slice(7)])}});let prior;")
 page.set_content(c,wait_until='load')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 load(page,'screen=today');page.get_by_role('button',name='Quick log').click();assert page.get_by_role('dialog').is_visible();assert page.get_by_role('button',name='Supplements').is_visible();page.keyboard.press('Tab');assert page.get_by_role('dialog').get_by_role('button',name='Food',exact=True).evaluate('(e)=>e===document.activeElement');page.keyboard.press('Escape');assert page.get_by_role('button',name='Quick log').evaluate('(e)=>e===document.activeElement');page.get_by_role('button',name='Why this?').click();assert page.get_by_role('dialog').is_visible();page.keyboard.press('Escape');page.close()
 page=b.new_page(viewport={'width':390,'height':844});page.on('pageerror',lambda e:errors.append(str(e)));load(page,'screen=biology');assert page.get_by_role('heading',name='My Biology').is_visible();assert page.get_by_role('link',name='Genetics',exact=True).get_attribute('href')=='#domain2';page.get_by_role('button',name='Explore genetics').click();assert page.get_by_role('dialog').is_visible();page.keyboard.press('Escape');assert not errors,errors
 print('PASS: Quick Log chooser, keyboard traversal, Escape/focus restoration, Why this disclosure, Genetics domain anchor mapping and detail simulation. Browser policy blocks top-level local navigation; full navigation not verified.');b.close()
