"""Pruebas de la interfaz con Chromium. Ejecutar después de build.py."""
import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright

web=Path(__file__).resolve().parents[1]/'build'/'assets'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,locale='es-MX')
    p.set_default_timeout(3000)
    errors=[]
    p.on('pageerror',lambda exc: (errors.append(str(exc)),print('ERROR',exc.stack[:550])))
    p.add_init_script("""window.DipsAndroid={save:(name,body)=>window.savedFile={name,body},printPage:html=>window.printed=html};""")
    origin='https://appassets.androidplatform.net/'
    def local(r):
        path=web/r.request.url.split('/')[-1]
        if path.is_file():r.fulfill(path=path)
        else:r.abort()
    p.route(origin+'*',local)
    p.goto(origin+'index.html')
    def state():return p.evaluate("JSON.parse(localStorage.getItem('dips_dona_conchy_pro_v4'))")
    def orders():
        s=state()
        return s['days'][s['activeDate']]['orders']
    def click(sel):p.locator(sel).first.click()
    def show(id):p.locator('#'+id).evaluate('(b)=>b.click()')
    def fill(id,val):p.locator('#'+id).fill(val)
    def txt(id):return p.locator('#'+id).inner_text()
    def nav(view):
        click(f'[data-mbview="{view}"]')
    def sub(view):
        click(f'[data-subview="{view}"]')
    def capture(name):
        if 'CAPTURE' in os.environ:p.screenshot(path=f'/tmp/{name}.png')
    assert orders()==[] and state()['cashFlow']['cashHand']==0
    assert all(i['stock']==0 for i in state()['inventory']['items'].values())
    p.evaluate("""()=>{const k='dips_dona_conchy_pro_v4',s=JSON.parse(localStorage[k]);
        s.inventory.items.cup250.stock=7;localStorage[k]=JSON.stringify(s)}""")
    p.reload()
    click('#btnToggleNewOrder')
    fill('fClient','Prueba, "Uno"')
    click('[data-act=of-step][data-f=ajo][data-s=s250][data-d="1"]')
    assert txt('fTotalPreview')=='$85',txt('fTotalPreview')
    p.select_option('#fZone','Recoge en Chenkú')
    assert txt('fTotalPreview')=='$50'
    click('#btnSaveOrder')
    assert txt('kpiRevenue')=='$50'
    assert state()['inventory']['items']['cup250']['stock']==6
    p.reload()
    assert len(orders())==1 and 'undefined' not in txt('ordersList')
    click('[data-iq-d="1"]')
    assert txt('kpiRevenue')=='$100' and state()['inventory']['items']['cup250']['stock']==5
    click('#btnUndo')
    assert txt('kpiRevenue')=='$50'
    click('#btnToggleNewOrder')
    fill('fClient','Prueba dos')
    click('#btnQuick1Combo')
    click('#btnToggleDeliveryFields')
    fill('fDeposit','75')
    click('#btnSaveOrder')
    assert txt('kpiRevenue')=='$250' and txt('cortePending')=='$175',txt('cortePending')
    assert state()['inventory']['items']['cup250']['stock']==2
    p.wait_for_timeout(200)
    capture('orders')
    show('btnExportJSON')
    backup=p.evaluate('savedFile.body')
    show('btnExportCSV')
    csv=p.evaluate('savedFile.body')
    assert json.loads(backup)['days'] and 'Prueba' in csv
    click('[data-act=mark-delivered]')
    click('[data-act=mark-paid]')
    assert txt('cortePending')=='$50'
    click('[data-filter=due]')
    assert p.locator('#ordersList .order-item').count()==1
    click('[data-filter=all]')
    click('#ordersList summary')
    click('[data-act=del-order]')
    assert len(orders())==1 and state()['inventory']['items']['cup250']['stock']==6
    show('btnClearDay')
    click('#btnConfirmCancel')
    assert len(orders())==1
    show('btnClearDay')
    click('#btnConfirmOk')
    assert len(orders())==0 and state()['inventory']['items']['cup250']['stock']==7
    def load(ext,data):
        show('btnOpenBackup')
        p.set_input_files('#inputImportJSON',dict(name='pedidos.'+ext,mimeType='application/json' if ext=='json' else 'text/csv',buffer=data.encode()))
        p.wait_for_timeout(160)
    load('json','{"days":{}}')
    assert not p.locator('#btnConfirmJsonImport').count() and len(orders())==0
    load('csv',csv)
    click('#btnConfirmJsonImport')
    assert len(orders())==2 and any(o['client']=='Prueba, "Uno"' for o in orders())
    load('json',backup)
    click('#btnConfirmJsonImport')
    assert len(orders())==2 and state()['inventory']['items']['cup250']['stock']==2
    assert txt('kpiRevenue')=='$250'
    print('Pedidos, importes, inventario, persistencia, CSV y JSON correctos')
    show('btnOpenPhotoCapture')
    fill('pcClient','Prueba foto')
    p.locator('.pc-qty[data-f=ajo][data-s=s500]').fill('1')
    click('#btnSavePhotoOrder')
    assert orders()[0]['matrix']['ajo']['s500']==1 and txt('kpiRevenue')=='$385'
    show('btnOpenPos')
    click('#btnPosCombo')
    fill('posReceived','100')
    click('#btnPosCompleteSale')
    assert txt('posTotalDisplay')=='$200'
    fill('posReceived','500')
    click('#btnPosCompleteSale')
    click('#btnExitPos')
    assert txt('kpiRevenue')=='$585'
    show('btnOpenLabels')
    click('#lblTabQR')
    click('#btnPrintQRLabels')
    assert p.evaluate('printed.includes("data:image/png")')
    click('#btnCloseLabels')
    nav('ruta')
    sub('temporada')
    fill('wlClient','Prueba espera')
    fill('wlQty','3')
    click('#btnAddWaitlist')
    click('[data-wl-promote]')
    assert orders()[0]['client']=='Prueba espera' and sum(x['s250'] for x in orders()[0]['matrix'].values())==3
    print('Captura, puesto, etiquetas y espera correctos')
    nav('hoy')
    click('#pasteWA')
    click('#btnTrySampleWa')
    click('#btnApplyParsedWa')
    assert p.input_value('#fCombo')=='1'
    click('#btnToggleNewOrder')
    def check_width(name):
        p.wait_for_timeout(80)
        width=p.evaluate('document.documentElement.scrollWidth')
        if width>p.viewport_size['width']+2:
            print('Ancho',name,width,p.evaluate("""Array.from(document.querySelectorAll('main *')).filter(x=>x.getBoundingClientRect().right>innerWidth+2 && !x.closest('.seg-control,.table-wrap')).map(x=>x.id||x.className||x.tagName).slice(0,7)"""))
    for view,prefix in [('ruta',''),('calendario','cal'),('temporada',''),('inventario','inv'),('costos','cost'),('historial','hist'),('clientes','cli'),('catalogo','')]:
        if view in ('calendario','temporada','historial','catalogo'):sub(view)
        else:nav(view)
        check_width(view)
        if prefix:
            for e in p.locator(f'button[id^={prefix}Sub]').all():
                e.evaluate('(b)=>b.click()')
                check_width(e.get_attribute('id'))
    show('btnDownloadQR')
    assert len(p.evaluate('savedFile.body'))>2000
    nav('hoy')
    p.evaluate("window.dipsSpeech('dos kilos combinados y medio kilo de ajo a las 8 am',false)")
    click('#btnApplyParsedWa')
    assert p.input_value('#fCombo')=='2' and txt('fTotalPreview')=='$500', txt('fTotalPreview')
    assert p.input_value('#fTime')=='08:00'
    show('btnOpenBackup')
    click("details:has(#pinDueno) > summary")
    fill('pinDueno','1234')
    fill('pinRep','4321')
    click('#btnSaveRolePins')
    click('#btnLockNow')
    for digit in '4321':click(f'[data-pk="{digit}"]')
    assert p.locator('#view-ruta').is_visible() and not p.locator('#btnOpenBackup').is_visible()
    click('#topbarMoreMenu summary')
    click('#changeProfile')
    for digit in '1234':click(f'[data-pk="{digit}"]')
    nav('hoy')
    assert p.locator('#view-hoy').is_visible()
    print('Dictado interpretado y cambio de perfil correctos')
    assert not errors,errors
    print('Navegación y QR correctos')
    browser.close()
