from portal_test_support import authorize_portal
from playwright.sync_api import sync_playwright
import os
import sys

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("RIGOR_CHROMIUM","/usr/bin/chromium"),args=['--no-sandbox'])
    page=browser.new_page();page.set_default_timeout(5000)
    authorize_portal(page)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8090')+'/kalkyle.html')
    page.locator('#start-simple').click()
    page.locator('#project-name').fill('Takprosjekt')
    page.locator('#project-submit').click()
    page.locator('#rates-tab').click()
    panel=page.locator('#actual-hours')
    panel.locator(':scope > summary').click()
    selections=panel.get_by_role('combobox')
    selections.select_option(index=1)
    row_id=selections.input_value()
    panel.get_by_label('Utførte timer',exact=True).fill('4')
    panel.get_by_label('Kilde (timeliste eller referanse)',exact=True).fill('Timeliste 1')
    panel.get_by_role('button',name='Lagre utførte timer').click()
    assert 'Plan mot faktisk' in panel.inner_text()
    first=page.evaluate('JSON.parse(window.testReadStorage("rigor-actual-hours-v1"))')
    assert len(first['projects'])==1
    project_id=next(iter(first['projects']))
    assert first['projects'][project_id][row_id]['hours']==4
    assert first['catalog']==[]
    panel.get_by_text('4 t faktisk',exact=False).filter(has_text='planlagt').first.click()
    panel.get_by_label('Kontrollert grunntid',exact=False).fill('0.11')
    panel.get_by_role('button',name='Godkjenn og lagre i eget bibliotek').click()
    assert 'Kalkylen er ikke endret' in panel.inner_text()
    panel.get_by_role('button',name='Bruk i dette prosjektet').click()
    assert 'Manuelle tider er beholdt' in panel.inner_text()
    store=page.evaluate('JSON.parse(window.testReadStorage("rigor-projects-v1"))')
    assert store[0]['snapshot']['timeCatalog'][0]['hours']==0.11
    page.locator('#project-back').click()
    page.locator('#start-simple').click()
    page.locator('#project-name').fill('Nytt prosjekt')
    page.locator('#project-submit').click()
    page.locator('#rates-tab').click()
    if not panel.locator(':scope > div').is_visible():
        panel.locator(':scope > summary').click()
    assert 'Plan mot faktisk' not in panel.inner_text()
    assert 'Eget grunntidsbibliotek' in panel.inner_text()
    assert not errors,errors
    browser.close()
    print('PASS: registrering, sammenligning, eksplisitt godkjenning, bruk og prosjektseparasjon')
