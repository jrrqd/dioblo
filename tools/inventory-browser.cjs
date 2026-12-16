// Run with a local game server and Playwright. The shot session uses an isolated
// character; game inputs, the real inventory buttons and item transfers run normally.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const base = process.env.BASE_URL || 'http://127.0.0.1:8931/';
const refresh = page => page.evaluate(()=>window.inventoryTest.interface.update());
async function exercise(browser,width,height,touch) {
  const page = await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try {
    await page.goto(new URL('?shot=1&scene=game&class=pemburu&frames=1&seed=204',base).href);
    await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
    await page.evaluate(async()=>{
      const {app}=await import('./src/main.js');
      const {setLanguage}=await import('./src/i18n.js');
      const {plainItem}=await import('./src/plain-item.js');
      const g=app.scene;
      window.inventoryTest=app;
      setLanguage('en');
      const ring=plainItem('cincin');
      ring.rarity='biru';
      ring.affixes=[
        {name:'Embun',stat:'cdr',kind:'prefix',value:12},
        {name:'Bayu',stat:'moveSpeed',kind:'suffix',value:10},
        {name:'Bara',stat:'burnFlat',kind:'suffix',value:7}
      ];
      g.char.skills.kawanan_kera=3;
      g.char.equipped.ring=null;
      g.char.equipped.weapon=plainItem('panah_rimba');
      g.char.equipped.chest=plainItem('baju_rimba');
      g.char.inv=[ring,plainItem('keris'),...Array.from({length:12},()=>plainItem('baju'))];
      app.interface.update();
    });
    const bag=page.getByRole('button',{name:'Bag',exact:true});
    await bag.focus(); await bag.click();
    await page.evaluate(()=>{const a=window.inventoryTest;a.step();a.interface.update();});
    const panel=page.getByRole('dialog',{name:'Inventory',exact:true});
    await panel.waitFor();
    if (process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'/inventory-'+width+'.png'});
    const pocket=panel.locator('.inventory-list');
    const tabs=panel.locator('.pack-views button');
    assert.equal(await tabs.first().getAttribute('aria-pressed'),'true');
    assert.ok(await tabs.first().evaluate(el=>el===document.activeElement));
    const ring=panel.locator('.item-row').first();
    assert.match(await ring.innerText(),/Cooldown reduction\s*\+12%/);
    assert.match(await ring.innerText(),/Move speed\s*\+10%/);
    assert.match(await ring.innerText(),/Burn\s*\+7/);
    assert.match(await panel.locator('.item-row').nth(1).innerText(),/Unavailable to Pemburu/);
    const layout=await panel.evaluate(el=>{
      const box=el.getBoundingClientRect(),items=el.querySelector('.inventory-list');
      return {inside:box.left>=0 && box.top>=0 && box.right<=innerWidth+1 && box.bottom<=innerHeight+1,
        scrolls:items.scrollHeight>items.clientHeight,overflows:items.scrollWidth>items.clientWidth};
    });
    assert.deepEqual(layout,{inside:true,scrolls:true,overflows:false});
    await panel.locator('button:enabled').last().focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.focusKey),'close');
    await page.keyboard.press('Shift+Tab');
    assert.ok(await panel.locator('button:enabled').last().evaluate(el=>el===document.activeElement));
    assert.ok(await page.evaluate(()=>window.inventoryTest.scene.showInv));
    const closeY=await panel.locator('.pack-header').evaluate(el=>el.getBoundingClientRect().top);
    await pocket.evaluate(el=>el.scrollTop=el.scrollHeight);
    assert.equal(await panel.locator('.pack-header').evaluate(el=>el.getBoundingClientRect().top),closeY);
    await ring.getByRole('button',{name:/^Equip ·/}).click();await refresh(page);
    assert.ok(await page.evaluate(()=>window.inventoryTest.scene.char.equipped.ring?.base==='cincin'));
    await tabs.nth(2).click();await refresh(page);
    const skill=panel.getByRole('button',{name:'Kawanan Kera',exact:true});
    await skill.click();
    const detail=panel.locator('.pack-spell');
    assert.equal(await panel.locator('.spell-slots button').count(),5);
    assert.match(await detail.innerText(),/monkey companions/i);
    assert.match(await detail.innerText(),/Rank 3\/5/);
    assert.match(await detail.innerText(),/15 Spirit/);
    assert.match(await detail.innerText(),/Cooldown 18.48 s/);
    assert.ok(await detail.locator('.pack-spell-icon').evaluate(el=>getComputedStyle(el).backgroundImage.includes('kraton-skills')));
    const untouched=await page.evaluate(()=>window.inventoryTest.scene.allies.length);
    assert.equal(untouched,0);
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/skills-'+width+'.png'});
    await tabs.nth(1).click();await refresh(page);
    assert.equal(await tabs.nth(1).getAttribute('aria-pressed'),'true');
    const sets=panel.locator('.pack-sets');
    assert.match(await sets.innerText(),/Active set bonuses/);
    assert.match(await sets.innerText(),/2\/3/);
    assert.match(await sets.innerText(),/projectile/i);
    const hero=panel.locator('.hero-stage canvas');
    assert.equal(await panel.locator('.gear-rail button').count(),7);
    const preview=()=>hero.evaluate(c=>c.toDataURL());
    const green=await preview();
    const angles=new Set([green]);
    const turn=panel.locator('.hero-turn');
    for(let i=0;i<8;i++){
      await turn.click();
      angles.add(await preview());
    }
    assert.equal(angles.size,8);
    assert((await preview())===green);
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/hero-'+width+'.png'});
    const chest=panel.locator('[data-focus-key="slot-chest"]');
    await chest.click();await refresh(page);
    const swap=panel.locator('[data-focus-key^="equip-"]').first();
    await swap.click();await refresh(page);
    assert.equal(await page.evaluate(()=>window.inventoryTest.scene.char.equipped.chest.base),'baju');
    assert((await preview())!==green,'Changing armor updates the portrait');
    await panel.locator('[data-focus-key^="equip-"]').last().click();await refresh(page);
    assert.equal(await page.evaluate(()=>window.inventoryTest.scene.char.equipped.chest.base),'baju_rimba');
    await chest.click();await refresh(page);
    const worn=panel.locator('.item-row').filter({hasText:'Embun'});
    assert.match(await worn.innerText(),/Cooldown reduction\s*-12%/);
    await page.evaluate(async()=>{
      const g=window.inventoryTest.scene,{plainItem}=await import('./src/plain-item.js');
      while(g.char.inv.length<20)g.char.inv.push(plainItem('baju'));
    });
    await refresh(page);
    assert.ok(await worn.getByRole('button',{name:/Bag full/}).isDisabled());
    await page.evaluate(()=>window.inventoryTest.scene.char.inv.pop());await refresh(page);
    await worn.getByRole('button',{name:/Move to bag/}).click();await refresh(page);
    const state=await page.evaluate(()=>{const g=window.inventoryTest.scene;return [g.char.inv.length,g.char.equipped.ring,g.char.inv.filter(i=>i.affixes?.[0]?.stat==='cdr').length]});
    assert.deepEqual(state,[20,null,1]);
    await page.keyboard.press('Escape');await refresh(page);
    assert.ok(await panel.count()===0 || await panel.isHidden());
    assert.ok(await bag.evaluate(el=>el===document.activeElement));
    assert.equal(await page.evaluate(()=>window.inventoryTest.sceneName),'game');
    const cast=await page.evaluate(()=>{
      const g=window.inventoryTest.scene,startMana=g.player.mana;
      const ok=g.player.useSkill(4);
      return {ok,allies:g.allies.length,cost:startMana-g.player.mana,cd:g.player.skillCds.kawanan_kera};
    });
    // The cooldown ring was returned to the bag before this cast.
    assert.deepEqual(cast,{ok:true,allies:2,cost:15,cd:21});
    const menu=page.getByRole('button',{name:'Settings',exact:true});
    await menu.focus();await menu.click();await refresh(page);
    const settings=page.getByRole('dialog',{name:'Settings',exact:true});
    await settings.waitFor();
    const select=settings.getByRole('combobox');
    assert.ok(await select.evaluate(el=>el===document.activeElement));
    const quality=settings.getByRole('button',{name:'Low graphics quality',exact:true});
    const initial=await quality.getAttribute('aria-pressed');
    await quality.focus();await page.keyboard.press('Space');await refresh(page);
    assert.notEqual(await quality.getAttribute('aria-pressed'),initial);
    assert.ok(await quality.evaluate(el=>el===document.activeElement));
    const volume=settings.getByRole('slider',{name:'Music volume'});
    await volume.focus();await page.keyboard.press('Home');await page.keyboard.press('ArrowRight');
    assert.equal(await volume.inputValue(),'1');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dioblo.mix.v1')).music),.01);
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/settings-'+width+'.png'});
    await select.selectOption('id');await refresh(page);
    assert.ok(await page.getByRole('dialog',{name:'Pengaturan',exact:true}).isVisible());
    await page.keyboard.press('Escape');await refresh(page);
    const returned=page.getByRole('button',{name:'Pengaturan',exact:true});
    assert.ok(await returned.evaluate(el=>el===document.activeElement));
    await page.evaluate(()=>{
      const g=window.inventoryTest.scene;
      g.canDrinkTirta=()=>true;g.canDescend=()=>false;
      g.nearbyDroppedItem=()=>null;
    });
    await refresh(page);
    const interact=page.locator('.recover-loot');
    assert.match(await interact.innerText(),/Teguk tirta/);
    await page.evaluate(()=>window.inventoryTest.scene.nearbyDroppedItem=()=>({}));
    await refresh(page);
    assert.match(await interact.innerText(),/Ambil barang/);
    await page.evaluate(()=>{
      const g=window.inventoryTest.scene;
      g.showMap=true;g.mapDirections=()=>'Lima langkah ke timur.';
    });
    await refresh(page);
    const map=page.getByRole('button',{name:'Peta',exact:true});
    assert.equal(await map.getAttribute('aria-description'),'Lima langkah ke timur.');
    await page.evaluate(()=>{window.inventoryTest.scene.showMap=false});await refresh(page);
    assert.equal(await map.getAttribute('aria-description'),null);
    assert.deepEqual(errors,[]);
    console.log(width+'×'+height+' passed inventory scrolling, comparisons and transfers, skill inspection and casting, settings focus and sliders, and pickup/spring prompt priority.');
  } finally { await page.close(); }
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    await exercise(browser,1280,720,false);
    await exercise(browser,568,320,true);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
