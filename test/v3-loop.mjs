/**
 * End-to-end loop check for the v3 harvest run.
 *
 *   node ~/.dsh/profiles/web/node_modules/.bin/webgame-harness run --scenario test/v3-loop.mjs
 *
 * It fast-forwards through: boon -> wave -> forge effect -> omen -> boss relic
 * -> final boss -> victory, and checks the persistent record was written.
 */
export default async function ({ page, assert, screenshot, log }) {
  const clickText = (selector, text) => page.evaluate(`(() => {
    const b = Array.from(document.querySelectorAll(${JSON.stringify(selector)})).find(x => x.textContent.includes(${JSON.stringify(text)}));
    if (!b) throw new Error('button not found: ' + ${JSON.stringify(text)});
    b.click();
    return true;
  })()`);

  await page.waitFor("window.__APP_READY__ === true");
  await page.evaluate(`(() => {
    window.gameManagerRef.meta.data.teeth = 0;
    window.gameManagerRef.meta.save();
    const b = Array.from(document.querySelectorAll('#start-screen button')).find(x => x.textContent.trim() === 'NEW GAME');
    b.click();
    return true;
  })()`);
  await page.waitFor("document.querySelectorAll('#boon-screen .boon-card').length === 3");
  await page.evaluate(`document.querySelector('#boon-screen .boon-card').click()`);
  await page.waitFor("getComputedStyle(document.querySelector('#wave-ready-screen')).display !== 'none'");
  await clickText('#wave-ready-screen button', 'START NEXT WAVE');
  await page.waitFor("window.gameManagerRef.state === 'PLAYING'");
  await page.evaluate(`(() => {
    const p = window.playerRef;
    p.stats.maxHealth = 9999;
    p.currentHealth = 9999;
    p.stats.dodge = 1;
    return true;
  })()`);

  // Wave 1 -> forge.
  await page.evaluate(`(() => {
    const gm = window.gameManagerRef;
    gm.economy.meat = 400;
    gm.waveNumber = 1;
    gm.upgradeHandler.completeWave(window.playerRef);
    return gm.state;
  })()`);
  await page.waitFor("window.gameManagerRef.state === 'FORGING'", { timeoutMs: 12000 });
  await page.evaluate('new Promise(r => setTimeout(r, 300))');
  const forge = await page.evaluate(`(() => ({
    state: window.gameManagerRef.state,
    cards: document.querySelectorAll('.forge-card').length,
    hasEffect: !!document.querySelector('.forge-card.forge-weapon_effect'),
    title: document.querySelector('.upgrade-title')?.textContent
  }))()`);
  log('forge ' + JSON.stringify(forge));
  assert.equal(forge.state, 'FORGING');
  assert.ok(forge.cards >= 4);
  assert.equal(forge.hasEffect, true);

  // Buy one effect through the slot overlay.
  await page.evaluate(`document.querySelector('.forge-card.forge-weapon_effect').click()`);
  await page.waitFor("!!document.querySelector('.slot-selection-overlay')");
  await page.evaluate(`(() => { const b = Array.from(document.querySelectorAll('.slot-btn')).find(x => !x.disabled); if (!b) throw new Error('no slot'); b.click(); return true; })()`);
  await page.evaluate('new Promise(r => setTimeout(r, 300))');
  const applied = await page.evaluate(`(() => {
    const p = window.playerRef;
    return { slots: p.weapons.map(w => Object.keys(w.appliedEffects || {}).length) };
  })()`);
  assert.ok(applied.slots.some(n => n > 0), 'forge effect applied');

  // Leave the forge -> omen -> wave 2.
  await page.evaluate(`document.querySelector('.forge-continue').click()`);
  await page.waitFor("window.gameManagerRef.state === 'OMEN_SELECT'");
  await page.evaluate('new Promise(r => setTimeout(r, 250))');
  const omens = await page.evaluate(`(() => ({
    cards: document.querySelectorAll('.omen-card').length,
    choices: window.gameManagerRef.omenManager.choices.map(o => o.id)
  }))()`);
  log('omens ' + JSON.stringify(omens));
  assert.equal(omens.cards, 2);
  await page.evaluate(`document.querySelector('.omen-card').click()`);
  await page.waitFor("window.gameManagerRef.state === 'WAVE_READY'");
  await clickText('#wave-ready-screen button', 'START NEXT WAVE');
  await page.waitFor("window.gameManagerRef.state === 'PLAYING'");

  // Boss 3 -> relic -> forge -> omen.
  await page.evaluate(`(() => {
    const gm = window.gameManagerRef;
    const p = window.playerRef;
    gm.waveNumber = 3;
    gm.waveController.isBossWave = true;
    gm.economy.meat = 500;
    gm.economy.dust = 5;
    const boss = gm.spawnManager.spawnEnemy('boss', p.root.position);
    boss.state = 'ACTIVE';
    boss.root.position.set(p.root.position.x + 5, 0, p.root.position.z);
    gm.combatHandler.processHit(p, boss, { damage: 99999, position: boss.root.position.clone() });
    const head = gm.limbs.find(l => l.type === 'boss_head');
    if (!head) throw new Error('boss head missing');
    gm.limbHandler.collectLimb(head);
    return gm.state;
  })()`);
  await page.waitFor("window.gameManagerRef.state === 'RELIC_SELECT'", { timeoutMs: 12000 });
  await page.evaluate('new Promise(r => setTimeout(r, 300))');
  const relics = await page.evaluate(`(() => ({
    cards: document.querySelectorAll('.relic-card').length,
    choices: window.gameManagerRef.currentRelicChoices.length
  }))()`);
  log('relics ' + JSON.stringify(relics));
  assert.equal(relics.cards, 3);
  await page.evaluate(`document.querySelector('.relic-card').click()`);
  await page.waitFor("window.gameManagerRef.state === 'FORGING'");
  await page.evaluate(`document.querySelector('.forge-continue').click()`);
  await page.waitFor("window.gameManagerRef.state === 'OMEN_SELECT'");
  await page.evaluate(`document.querySelector('.omen-card').click()`);
  await page.waitFor("window.gameManagerRef.state === 'WAVE_READY'");
  await clickText('#wave-ready-screen button', 'START NEXT WAVE');
  await page.waitFor("window.gameManagerRef.state === 'PLAYING'");
  await page.evaluate('new Promise(r => setTimeout(r, 700))');
  await screenshot('v3-loop-wave.png');

  // Final appointment -> victory.
  await page.evaluate(`(() => {
    const gm = window.gameManagerRef;
    const p = window.playerRef;
    gm.waveNumber = 9;
    gm.waveController.isBossWave = true;
    gm.runStatsManager.stats.bossesKilled = 2;
    const boss = gm.spawnManager.spawnEnemy('boss_final', p.root.position);
    boss.state = 'ACTIVE';
    boss.root.position.set(p.root.position.x + 6, 0, p.root.position.z);
    boss.currentHealth = boss.stats.maxHealth * 0.45;
    boss.checkEnrage(gm);
    gm.combatHandler.processHit(p, boss, { damage: 99999, position: boss.root.position.clone() });
    const head = gm.limbs.find(l => l.type === 'boss_head');
    if (!head) throw new Error('final head missing');
    gm.limbHandler.collectLimb(head);
    return gm.state;
  })()`);
  await page.waitFor("window.gameManagerRef.state === 'VICTORY'", { timeoutMs: 15000 });
  await page.evaluate('new Promise(r => setTimeout(r, 400))');
  const done = await page.evaluate(`(() => {
    const gm = window.gameManagerRef;
    return {
      state: gm.state,
      summary: gm.lastSummary,
      meta: JSON.parse(localStorage.getItem('limb_reaper_meta_v1') || '{}'),
      screen: getComputedStyle(document.querySelector('#victory-screen')).display
    };
  })()`);
  log('victory ' + JSON.stringify({ state: done.state, waves: done.summary?.wavesCleared, teeth: done.meta.teeth, screen: done.screen }));
  assert.equal(done.state, 'VICTORY');
  assert.equal(done.summary.victory, true);
  assert.equal(done.summary.wavesCleared, 9);
  assert.ok(done.meta.teeth >= 28, 'teeth paid for the run');
  assert.notEqual(done.screen, 'none');
  await screenshot('v3-loop-victory.png');
}
