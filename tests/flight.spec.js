const { test, expect } = require('@playwright/test');

test('pick a flight, practise, switch level and return to the house', async ({page}) => {
  await page.setViewportSize({width:390,height:720});
  await page.emulateMedia({reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/?q=0&date=2026-12-14');
  await expect(page.locator('body')).toHaveClass(/ready/,{timeout:60000});
  await page.click('#play-btn');
  await page.click('#play');
  await expect(page.locator('#flight')).toBeVisible({timeout:30000});
  await expect(page.locator('[value=gentle]')).toBeChecked();
  await page.click('#flight-practice');
  await expect(page.locator('#g-tune')).toContainText('∞ Practice');
  await expect(page.locator('#mist')).not.toHaveClass(/on/);
  await page.click('#end-practice');
  await page.check('[value=normal]');
  await page.click('#flight-start');
  await expect(page.locator('#g-tune')).toContainText('Normal');
  await expect(page.locator('#end-practice')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('body')).not.toHaveClass(/game/,{timeout:30000});
  await page.setViewportSize({width:320,height:568});
  await page.click('#play-btn');
  await page.click('#play');
  await expect(page.locator('#flight')).toBeVisible({timeout:30000});
  await expect(page.locator('#flight-start')).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(page.locator('body')).not.toHaveClass(/game/,{timeout:30000});
  expect(errors).toEqual([]);
});

test('mouse steering responds at both edges and over flight controls', async ({page}) => {
  await page.setViewportSize({width:1280,height:720});
  await page.goto('/?game&q=0&steps=1');
  await page.click('#flight-practice');
  // Freeze the automatic clock so each move gets exactly one steering step.
  const move = async (x,y=360) => {
    await page.mouse.move(x,y);
    return page.evaluate(() => window.__gamePerf(1).stats);
  };
  const left = await move(0);
  expect(left.targetX).toBe(-10);
  expect(left.x).toBeLessThan(0);
  expect((await move(65)).targetX).toBeGreaterThan(left.targetX);
  const right = await move(1279);
  expect(right.targetX).toBe(10);
  expect((await move(1214)).targetX).toBeLessThan(right.targetX);

  for (const [selector,sign] of [['#sound',1],['#g-quit',-1]]) {
    await move(640);
    const box = await page.locator(selector).boundingBox();
    const x = box.x+box.width/2, y = box.y+box.height/2;
    expect(await page.evaluate(([x,y])=>document.elementFromPoint(x,y).id,[x,y])).toBe(selector.slice(1));
    expect((await move(x,y)).targetX*sign).toBeGreaterThan(9);
  }
  await page.keyboard.down('ArrowRight');
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  expect(Math.abs((await move(640)).targetX)).toBeLessThan(0.02);
  await page.keyboard.up('ArrowRight');
});

test('flight speeds, green cues, unlimited practice, miss directions and records', async ({page}) => {
  await page.goto('/?q=0&steps=1&date=2026-12-14');
  await expect(page.locator('body')).toHaveClass(/ready/,{timeout:60000});
  // Exercise the real simulation at a fixed timestep without rendering every frame.
  const result = await page.evaluate(async () => {
    const {createGame} = await import('/js/game.js');
    const {missHint,records} = await import('/js/flight.js');
    const audio = new Proxy({}, {get:()=>()=>24});
    const dom = document.createElement('canvas');
    const seed = 'night-one';
    const game = createGame({dom,seed,audio,adaptive:false});
    const cue = document.getElementById('flight-cue');
    function run(level, practice) {
      game.start();
      document.querySelector('#flight [value='+level+']').click();
      document.getElementById(practice ? 'flight-practice' : 'flight-start').click();
      const start = game.stats.v;
      let green = false, early = false, sent = false;
      const drop = () => window.dispatchEvent(new KeyboardEvent('keydown',{key:' '}));
      for (let frame=0;frame<3600;frame++) {
        game.update(1/30);
        if (frame === 76) drop();
        if (cue.textContent === 'Too early') early = true;
        if (game.stats.ready && !sent) {
          green = cue.classList.contains('ready') && cue.textContent === 'DROP NOW!';
          drop(); sent = true;
        }
        if (game.stats.state === 'over') break;
      }
      const stats = game.stats;
      game.stop();
      return {start,green,early,stats};
    }
    const training = run('gentle',true);
    const saved = Object.keys(localStorage).filter(k=>k.startsWith('advent-md-'));
    localStorage.setItem('advent-md-best','99999');
    const flights = ['gentle','normal','expert'].map(level=>run(level,false));
    const scores = ['gentle','normal','expert'].map(level=>records(level,seed));
    const hints = [[1,-3],[0,4],[3,1],[-4,0]].map(args=>missHint(...args));
    return {training,saved,flights,scores,hints};
  });
  expect(result.saved).toEqual([]);
  expect(result.training.stats).toMatchObject({magic:100,state:'play'});
  expect(result.training.green).toBe(true);
  expect(result.training.early).toBe(true);
  expect(result.training.stats.delivered).toBeGreaterThan(0);
  expect(result.hints).toEqual(['Too early','Too late','Too far left','Too far right']);
  for (const [i,run] of result.flights.entries()) {
    expect(run.start).toBeCloseTo([11.05,14.45,17][i],0);
    expect(run.stats.state).toBe('over');
    expect(result.scores[i].night).toBe(run.stats.score);
    expect(result.scores[i].best).toBe(i===2 ? 99999 : run.stats.score);
  }
});
