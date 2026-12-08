from playwright.sync_api import sync_playwright
from pathlib import Path
import json,hashlib
root=Path(__file__).parent
pages=['home','profile','profileEdit','food','foodEdit','health','healthEdit','goals','reportInfluence','appearance','units','training','athlete','athleteEdit','equipment','fuel','fuelEdit','library','region','reports','reportDetail','reportDelete','add','connections','deviceDelete','privacy','learning','memory','data','export','experienceDelete','delete','deleted','account','signout','membership','upgrade','experimental','about','safety']
result={'layout':{'passed':0,'failed':[]},'journeys':{},'page_errors':[],'html_sha256':hashlib.sha256((root/'index.html').read_bytes()).hexdigest()}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']); page=browser.new_page();page.set_default_timeout(2500);page.on('dialog',lambda d:d.dismiss());page.on('pageerror',lambda e:result['page_errors'].append(str(e)));page.set_content((root/'index.html').read_text(),wait_until='load');page.evaluate("S.membership='Active';S.dev=true;S.current='BL-1042';S.reviewIds=['BL-1042'];S.scope='selected'")
 for mode in ['Everyday','Athlete']:
  for theme in ['Light','Dark']:
   for width in [320,390,768,1440]:
    page.set_viewport_size({'width':width,'height':900})
    for scale in [100,200]:
     page.evaluate(f"S.mode='{mode}';S.theme='{theme}';document.documentElement.style.fontSize='{scale}%'")
     for screen in pages:
      page.evaluate(f"go('{screen}')")
      check=page.evaluate("({width:document.documentElement.scrollWidth,view:innerWidth,logo:document.getElementById('logo').complete&&document.getElementById('logo').naturalWidth>0,heading:!!document.querySelector('h1')})")
      if check['width']<=check['view'] and check['logo'] and check['heading']:result['layout']['passed']+=1
      else:result['layout']['failed'].append([mode,theme,width,scale,screen,check])
     if scale==100 and width in [390,1440]:
      page.evaluate("go('home')");page.screenshot(path=str(root/f'home-{mode}-{theme}-{width}.png'),full_page=True)
 page.set_viewport_size({'width':390,'height':844});page.evaluate("document.documentElement.style.fontSize='100%';S.mode='Everyday';S.theme='Light';S.membership='Everyday';go('appearance')")
 def test(name,fn):
  try:fn();result['journeys'][name]='PASS'
  except Exception as e:result['journeys'][name]='FAIL: '+str(e)
 def click(t):page.get_by_role('button',name=t,exact=True).last.click()
 def check(expr):assert page.evaluate(expr),expr
 def gate():
  click('Explore Athlete · Premium');check("S.page==='upgrade'&&S.mode==='Everyday'");page.evaluate("membership('Active');go('appearance')");click('Switch to Athlete');check("S.mode==='Athlete'");page.evaluate("membership('Expired')");check("S.mode==='Everyday'&&S.records.length===5")
 test('membership gate and expiry preservation',gate)
 def profile():
  page.evaluate("go('profileEdit')");page.locator('[name=weight]').fill('85');click('Save changes');check("S.profile.weight==='85'")
 test('profile edit',profile)
 def units():
  page.evaluate("go('units')");page.get_by_label('Body weight',exact=True).select_option('lb');check("S.units['Body weight']==='lb'&&S.profile.weight==='85'")
 test('independent unit preference',units)
 def food():
  page.evaluate("go('foodEdit')");page.locator('[name=less]').fill('Mushrooms');click('Save changes');check("S.food.less==='Mushrooms'")
 test('food preference edit',food)
 def health():
  page.evaluate("go('healthEdit')");page.locator('[name=conditions]').fill('');page.locator('[name=assertion]').select_option('none-reported');click('Save changes');check("S.conditions.length===0&&S.assertion==='none-reported'")
 test('reported absence versus unknown',health)
 def influence():
  page.evaluate("go('reportInfluence')");page.locator('[name=enabled]').check();page.locator('[name=restore]').check();click('Save changes');check("S.report&&S.ignored===0")
 test('report influence and restoration',influence)
 def mass():
  page.evaluate("membership('Active');go('athleteEdit')");click('Use latest Profile weight');click('Use this weight in draft');click('Save changes');check("S.athlete.mass==='85'&&!S.targets.review&&!S.targets.health")
 test('reference copy invalidates review',mass)
 def source():
  page.evaluate("S.category='Genetics';go('reports')");page.locator('main input[type=checkbox]').first.check();click('Delete selected (1)');page.locator('[name=confirm]').check();click('Delete confirmed sources');check("!S.records.some(r=>r.active)&&S.records.some(r=>r.id==='GN-0082')")
 test('active genetics deletion without promotion',source)
 def outage():
  page.evaluate("S.availability='Unavailable';go('reports')");assert page.get_by_text('Source unavailable. Not an empty account.').is_visible();click('Retry');check("S.availability==='Available'")
 test('source outage recovery',outage)
 def memory():
  page.evaluate("go('memory')");click('Remove remembered context');check("S.memory.length===0&&S.records.length===4")
 test('memory removal separate from source records',memory)
 def export():
  page.evaluate("go('export')");assert page.locator('#download').is_disabled();page.locator('main input[type=checkbox]').check();assert page.locator('#download').is_enabled();click('Download my records');assert page.get_by_role('status').get_by_text('Export demonstrated; no real data downloaded.').is_visible()
 test('export acknowledgment',export)
 def delete():
  page.evaluate("go('delete')");page.locator('[name=password]').check();page.locator('[name=phrase]').fill('DELETE ACCOUNT');page.locator('[name=ack]').check();click('Delete demo account');check("S.page==='deleted'")
 test('account deletion simulation',delete)
 browser.close()
(root/'QA.json').write_text(json.dumps(result,indent=2));print(json.dumps({**result,'layout':{'passed':result['layout']['passed'],'failures':len(result['layout']['failed']),'examples':result['layout']['failed'][:5]}},indent=2))
