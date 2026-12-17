from portal_test_support import authorize_portal
import sys, os, re
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE', '/usr/bin/chromium'), args=['--no-sandbox'])
    page = b.new_page(viewport={'width': 390, 'height': 844})
    authorize_portal(page)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8096') + '/kalkyle.html')
    page.locator('#start-detailed').click()
    page.locator('#project-name').fill('Postsatser')
    page.locator('#project-submit').click()
    page.locator('#library-browser summary').click()
    page.locator('#library-search').fill('Riving av benkeplate')
    card = page.locator('.library-card').first
    card.locator('summary').click()
    card.get_by_role('button',name='Legg til valgte oppgaver').click()
    page.locator('#library-close').click()
    row = page.locator('tr[data-row-index]').first
    row.locator('[data-field=quantity]').fill('10')
    row.locator('[data-field=hours]').fill('0.5')
    row.locator('[data-field=factor]').fill('1')
    row.get_by_role('button',name='Satser',exact=True).click()
    dialog = page.locator('#rate-override-dialog')
    dialog.get_by_label('Timekostnad før påslag (kr/t)').fill('200')
    dialog.get_by_label('Arbeidspåslag (%)').fill('0')
    dialog.get_by_role('button',name='Lagre satser').click()
    expect(row.get_by_role('button',name='Satser: egne')).to_be_visible()
    expect(page.locator('#labor-total')).to_have_text(re.compile(r'1\s000'))
    page.reload()
    page.get_by_role('button',name='Åpne prosjekt').click()
    expect(row.get_by_role('button',name='Satser: egne')).to_be_visible()
    row.get_by_role('button',name='Satser: egne').click()
    expect(dialog.get_by_label('Arbeidspåslag (%)')).to_have_value('0')
    dialog.get_by_role('button',name='Bruk prosjektsatser').click()
    expect(row.get_by_role('button',name='Satser',exact=True)).to_be_visible()
    assert not errors,errors
    b.close()
