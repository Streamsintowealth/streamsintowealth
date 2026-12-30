"""Run from the repository root with Playwright and Chromium installed."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)+'/'
Path('previews').mkdir(exist_ok=True)
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for width in (390,820,1440,340):
        p=b.new_page(viewport={'width':width,'height':880},has_touch=width<900)
        p.set_default_timeout(5000)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base) else route.abort())
        for n in ['index','research','opportunities','econ','leaders','markets','industry-web','news']:
            try:
                p.goto(base+n+'.html')
                if n=='opportunities':
                    p.wait_for_url('**/research.html#compare')
                p.locator('h1').first.wait_for()
                p.screenshot(path='previews/'+n+'-'+str(width)+'.png')
                assert p.locator('#rail nav a').count()==7
                assert p.locator('#dock').is_visible()==(width<=950)
                assert p.evaluate('document.documentElement.scrollWidth')<=width+1, 'Horizontal overflow'
                if width<=950:
                    p.click('#more')
                    assert p.locator('dialog nav a').count()==3
                    p.keyboard.press('Escape')
                p.click('#languageToggle')
                p.click('#languageToggle')
                if n=='index':
                    p.click('.hero [data-guide]')
                    p.click('[data-goal="swot"]')
                    p.fill('#guideQ input','Microsoft')
                    p.press('#guideQ input','Enter')
                    p.wait_for_url('**/research.html?symbol=MSFT#swot')
                    assert p.locator('[data-tab=swot]').inner_text()=='Pros & risks'
                    p.click('#toggleCompare')
                    p.wait_for_selector('#addQ')
                    assert 'research.html' in p.url
                    p.click('#toggleCompare')
                    p.wait_for_selector('.risk')
                    p.goto(base+'index.html')
                    p.fill('#heroQ input','inflation')
                    p.press('#heroQ input','Enter')
                    p.wait_for_url('**/econ.html?id=CPIAUCSL')
                    p.goto(base+'index.html')
                    p.fill('#heroQ input','Delta Air Lines')
                    p.press('#heroQ input','Enter')
                    p.wait_for_url('**/research.html?symbol=DAL')
                if n=='research':
                    p.click('#save')
                    p.click('#expand')
                    p.click('#close')
                    for tab in ['charts','financials','swot','industry','news','overview']:
                        p.click('[data-tab="'+tab+'"]')
                        p.wait_for_selector('[data-tab="'+tab+'"][aria-pressed=true]')
                        if tab=='swot':assert p.locator('.risk').count()==4 and p.locator('.risk li').count()==12
                    p.locator('#research summary').filter(has_text='My research notes').click()
                    p.fill('textarea','check filing')
                    p.reload()
                    assert p.locator('textarea').input_value()=='check filing'
                if n=='opportunities':
                    assert p.locator('[data-add]').first.get_attribute('data-add')=='AAL'
                    p.locator('[data-add]').first.click()
                    p.fill('#addQ input','MSFT')
                    p.press('#addQ input','Enter')
                    p.wait_for_selector('.comparison>article:nth-child(3)')
                    assert p.locator('.comparison>article').count()==3
                    p.locator('summary').filter(has_text='Compare financial figures').click()
                    p.locator('[data-figure]').first.fill('FY 2025')
                    p.reload()
                    assert p.locator('[data-figure]').first.input_value()=='FY 2025'
                    for i in range(4):p.click('[data-focus="'+str(i)+'"]')
                    p.locator('[data-del]:visible').first.click()
                    assert p.locator('.comparison>article').count()==2
                if n=='econ':
                    p.click('[data-eid=UNRATE]')
                    p.click('[data-range="12"]')
                    assert p.locator('#scrub').get_attribute('max')=='11'
                    for tab in ['calendar','rankings','indicators']:p.click('[data-tab="'+tab+'"]')
                if n=='leaders':
                    p.fill('#leaderQuery','Wes Moore')
                    assert 'Moore' in p.inner_text('#leaderResults')
                    for tab in ['senate','house','featured']:p.click('[data-siw-leader-view="'+tab+'"]')
                if n=='markets':
                    assert p.locator('.sector-button').count()==11
                    p.click('[data-tab=cycle-checklist]')
                    p.click('#demo')
                    assert '5 / 5' in p.inner_text('#progress')
                    p.click('#clear')
                    p.click('[data-tab=cycle-sectors]')
                    p.click('.matrixlink')
                    p.wait_for_selector('.matrix')
                    assert p.locator('.matrix a').count()==107
                    p.locator('.matrix a').first.click()
                    p.wait_for_selector('#sector-content')
                if n=='industry-web':
                    if width>760:
                        p.click('#zoomIn')
                        p.click('#fitMap')
                    assert p.locator('.branch').count()==4
                    p.click('#showAll')
                    assert p.locator('.branch').count()>4
                    for view in ['company','industries','government']:
                        p.click('[data-view='+view+']')
                        p.locator('.branch').first.click()
                        p.wait_for_selector('.relInfo')
                        p.click('#close')
                    p.click('#listView')
                    p.fill('#findNode','no results xyz')
                    assert p.locator('.branch').count()==0
                    p.click('#mapView')
                    p.fill('#search','NVDA')
                    p.press('#search','Enter')
                    p.wait_for_selector('.hub:has-text("NVDA")')
                    assert p.locator('.paths path').count()==4
                if n=='news':
                    p.fill('#nq','test')
                    p.select_option('#nt','Economy')
            except Exception as err:
                errors.append((width,n,str(err)))
        p.close()
    b.close()
server.shutdown()
if errors:raise AssertionError(errors)
print('Desktop, tablet and phone checks passed. External providers were disabled.')
