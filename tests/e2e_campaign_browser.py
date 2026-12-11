"""Teste de navegador (Playwright/Chromium) — M12 campanha + Update alpha 4.
Sobe um servidor HTTP local na raiz do projeto, abre dev/integrated-preview.html e percorre:
fontes locais, menu em coluna única, ausência do info do banco, parada temática, resultados,
mapa, chefe (timeout, derrota, retry no checkpoint, vitória), próxima região e reinício.
Requer: pip install playwright && playwright install chromium.  Uso: python tests/e2e_campaign_browser.py
"""
import atexit, os, subprocess, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
atexit.register(_srv.terminate)
time.sleep(1.5)
from playwright.sync_api import sync_playwright
import json
fails=[]
def check(c,msg):
    print(('PASS ' if c else 'FAIL ')+msg)
    if not c: fails.append(msg)
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':390,'height':800})
    errs=[]
    pg.on('console',lambda m: errs.append(m.type+': '+m.text) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
    pg.clock.install()
    pg.goto('http://localhost:8765/dev/integrated-preview.html')
    pg.clock.run_for(500)
    pg.wait_for_selector('#screen-menu:not([hidden])',timeout=15000)
    check(pg.locator('#menu-bank-info').count()==0,'menu sem info do banco')
    check(pg.evaluate("[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family).sort().join()")=='Pixeloid Sans,Silkscreen','fontes locais carregadas')
    check(len(pg.evaluate("getComputedStyle(document.querySelector('.bq5-menu')).gridTemplateColumns").split())==1,'menu em coluna única')
    pg.click('[data-action=go-campaign]')
    pg.wait_for_selector('#screen-campaign-hub:not([hidden])')
    check('Norte ao Sul' in pg.inner_text('#screen-campaign-hub'),'hub novo com descrição do modo')
    pg.click('#campaign-continue-btn')
    pg.wait_for_selector('#screen-campaign-map:not([hidden])')
    check(pg.locator('.bq5-cmap__region[data-state=locked]').count()==4,'mapa: 4 regiões bloqueadas')
    # --- foco de região: Norte/Cultura (parada temática)
    pg.click('#mapa-norte')
    check(pg.inner_text('#campaign-region-name').strip()=='Norte','foco Norte no topo do mapa')
    check(not pg.is_visible('#campaign-map-wrap'),'mapa PNG oculto em modo foco')
    pg.click('.bq5-point__btn[data-value="norte:cultura"]')
    pg.wait_for_selector('#screen-play:not([hidden])')
    check(pg.evaluate("BQ5.engine.state().mode")=='stage','engine em modo stage')
    for i in range(10):
        pg.click('#play-options .bq5-option[data-index="0"]')
        pg.click('#play-next'); pg.click('#play-next')
    pg.wait_for_selector('#screen-results:not([hidden])')
    check(pg.is_visible('#results-stage'),'bloco stage visível nos resultados')
    print('  stage text:',pg.inner_text('#results-stage-text'))
    check(pg.is_visible('#results-campaign'),'botão Mapa visível')
    hist=pg.evaluate("JSON.stringify(BQ5.screens.results.getHistory())")
    check(hist=='[]','parada da campanha não entra no histórico: '+hist)
    rec=pg.evaluate("JSON.stringify(BQ5.storage.getCampaignV2())")
    print('  v2:',rec)
    pg.click('#results-replay')
    pg.wait_for_selector('#screen-play:not([hidden])')
    check(pg.evaluate("BQ5.engine.state().mode")=='stage' and pg.evaluate("BQ5.engine.state().region")=='norte','replay recomeça a mesma parada')
    pg.click('[data-action=quit-game]'); pg.click('[data-action=modal-confirm]')
    pg.wait_for_selector('#screen-menu:not([hidden])')
    prog=pg.inner_text('#menu-progress-count'); print('  menu prog',prog)
    # --- libera chefe: 10/10 nos 5 pontos
    pg.evaluate("""()=>{const v=BQ5.storage.getCampaignV2();v.tiers.edu={points:{},bosses:{}};
      ['cultura','economia','animais','natureza','cidades'].forEach(t=>v.tiers.edu.points['norte:'+t]={best:10});BQ5.storage.saveCampaignV2(v);}""")
    pg.click('[data-action=go-campaign]'); pg.wait_for_selector('#screen-campaign-hub:not([hidden])')
    pg.click('#campaign-continue-btn'); pg.wait_for_selector('#screen-campaign-map:not([hidden])')
    pg.click('#mapa-norte')
    check(not pg.locator('.bq5-route__boss').first.is_disabled(),'chefe liberado com 50/50')
    pg.click('.bq5-route__boss')
    pg.wait_for_selector('#screen-boss:not([hidden])')
    check(pg.locator('#boss-hand .bq5-boss__card:visible').count()==3,'3 cartas')
    def snap(): return pg.evaluate("BQ5.campaign.fightSnapshot()")
    def round_(correct=True):
        pg.click('#boss-hand .bq5-boss__card[data-value="0"]')
        pg.clock.run_for(4100)  # Alpha 13: espera verde (~900ms) + revelação (3s)
        f=snap(); q=[c for c in f['hand'] if c['revealed']][0]['question']
        idx=q['a'] if correct else (q['a']+1)%4
        pg.click('#boss-options .bq5-option[data-index="%d"]'%idx)
        pg.click('#boss-confirm')
        return pg.evaluate("BQ5.campaign.fightSnapshot()")
    # 1ª rodada: espera revelação desabilitada
    pg.click('#boss-hand .bq5-boss__card[data-value="1"]')
    pg.clock.run_for(1000)  # Alpha 13: espera verde antes da carta ser revelada
    check(pg.locator('#boss-options .bq5-option').first.is_disabled(),'alternativas desabilitadas na pausa de revelação')
    pg.clock.run_for(3200)
    check(not pg.locator('#boss-options .bq5-option').first.is_disabled(),'alternativas liberadas após 3s')
    # timeout: deixa o tempo esgotar (30s)
    pg.clock.run_for(31000)
    f=snap(); check(f['playerHp']<1000 and f['phase']=='gap','timeout tira HP e vai ao intervalo: hp=%s phase=%s'%(f['playerHp'],f['phase']))
    pg.clock.run_for(2200)
    check(snap()['phase']=='choosing','próxima mão após ~2s')
    # acertos até chefe cair a checkpoint (<=75%) e depois perder de propósito
    for i in range(4):
        f=round_(True); pg.clock.run_for(2200)
    f=snap(); print('  boss hp',f['bossHp'],'checkpoint',f['checkpointHit'])
    guard=0
    while not f['over'] and guard<40:
        f=round_(False); guard+=1
        if not f['over']: pg.clock.run_for(2200); f=snap()
    check(f['over']=='loss','derrota alcançada')
    check(pg.is_visible('#boss-retry') and pg.is_visible('#boss-end'),'painel de derrota + botão retry')
    pg.click('#boss-retry')
    f=snap(); check(f['playerHp']==1000 and f['bossHp']==750,'retry: jogador 1000, chefe no checkpoint 750 (obtido %s/%s)'%(f['playerHp'],f['bossHp']))
    guard=0
    while not f['over'] and guard<40:
        f=round_(True); guard+=1
        if not f['over']: pg.clock.run_for(2200); f=snap()
    check(f['over']=='win','vitória alcançada')
    check(pg.is_visible('#boss-finish'),'botão concluir')
    pg.click('#boss-finish')
    pg.wait_for_selector('#screen-campaign-map:not([hidden])')
    check(pg.inner_text('#campaign-region-name').strip()=='Nordeste','foco na região seguinte após vitória')
    check(pg.locator('.bq5-route__node[data-region=nordeste] .bq5-point').count()==5,'5 paradas em foco')
    check(pg.inner_text('#campaign-done').strip()=='1','progresso 1 região')
    # voltar ao menu e recomeçar pelo hub
    pg.click('#campaign-back-menu'); pg.wait_for_selector('#screen-menu:not([hidden])')
    pg.click('[data-action=go-campaign]'); pg.wait_for_selector('#screen-campaign-hub:not([hidden])')
    pg.click('#campaign-continue-btn'); pg.wait_for_selector('#screen-campaign-map:not([hidden])')
    check(pg.text_content('#campaign-done').strip()=='1','mapa mostra 1 região concluída')
    pg.click('#campaign-back-menu'); pg.wait_for_selector('#screen-menu:not([hidden])')
    pg.click('[data-action=go-campaign]'); pg.wait_for_selector('#screen-campaign-hub:not([hidden])')
    pg.click('#campaign-restart-btn'); pg.click('[data-action=modal-confirm]')
    pg.click('#campaign-continue-btn'); pg.wait_for_selector('#screen-campaign-map:not([hidden])')
    check(pg.text_content('#campaign-done').strip()=='0','restart zera o progresso no mapa')
    pg.click('#campaign-back-menu'); pg.wait_for_selector('#screen-menu:not([hidden])')
    print('errors:',errs)
    check(not errs,'sem erros de console')
    b.close()
print('FALHAS:',fails)
sys.exit(1 if fails else 0)
