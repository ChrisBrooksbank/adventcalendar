const {test, expect} = require('@playwright/test');
const {deflateRawSync} = require('node:zlib');
const gift = data => '#gift=1' + deflateRawSync(JSON.stringify(data)).toString('base64url');
const load = async (page, query) => {
  await page.goto('/?q=0&'+query);
  await expect(page.locator('body')).toHaveClass(/ready/,{timeout:60000});
};
test.use({viewport:{width:390,height:844}});

test('December boundaries, completed scrapbook and January rollover', async ({page}) => {
  await page.clock.setFixedTime(new Date(2026,11,1,10));
  await load(page,'steps=1');
  await expect(page.locator('#status')).toContainText('1 door waiting');
  await page.evaluate(()=>localStorage.setItem('advent-2026',JSON.stringify(Array.from({length:24},(_,i)=>i+1))));
  await page.clock.setFixedTime(new Date(2026,11,24,10));
  await page.reload();
  await expect(page.locator('#status')).toContainText('Happy Christmas Eve');
  await page.click('#book');
  await expect(page.locator('.memory')).toHaveCount(24);
  await page.keyboard.press('Escape');
  await page.clock.setFixedTime(new Date(2026,11,25,10));
  await expect(page.locator('#status')).toContainText('Merry Christmas',{timeout:60000});
  await expect(page.locator('#today')).toBeHidden();
  await page.clock.setFixedTime(new Date(2027,0,1,10));
  await expect(page.locator('#status')).toContainText('first door opens',{timeout:60000});
  await page.click('#book');
  await expect(page.locator('.memory')).toHaveCount(0);
});

test('keyboard door selection, persistent controls and a saved story',async ({page})=>{
  // Skip the long camera journey on software WebGL. The tablet test covers it in full.
  await page.emulateMedia({reducedMotion:'reduce'});
  await load(page,'date=2026-12-01');
  await page.click('#sound');
  await page.click('#settings');
  await page.locator('#music').fill('35');
  await page.locator('#effects').fill('60');
  await page.selectOption('#quality','1');
  await Promise.all([page.waitForURL(url=>!url.searchParams.has('q')),page.click('#apply')]);
  await expect(page.locator('body')).toHaveClass(/ready/,{timeout:60000});
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed','false');
  await page.click('#settings');
  await expect(page.locator('#music')).toHaveValue('35');
  await expect(page.locator('#effects')).toHaveValue('60');
  await expect(page.locator('#quality')).toHaveValue('1');
  await page.keyboard.press('Escape');
  await page.click('#book');
  expect(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  await page.getByLabel('Choose a door').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('body')).toHaveClass(/day/,{timeout:60000});
  await page.keyboard.press('Escape');
  await page.click('#book');
  await expect(page.locator('.memory')).toContainText('The First Snowflake');
});

test('gift drafts, preview, QR, opening card and modal focus',async ({page})=>{
  await load(page,'date=2026-12-01');
  await page.click('#gift-btn');
  await page.locator('#gift .gift-x').focus();
  await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(()=>!document.activeElement.closest('header,#hud,#g-card'))).toBeTruthy();
  await page.fill('[name=n1]','A Christmas wish');
  await page.fill('[name=greeting]','A card for you!');
  await page.selectOption('[name=theme]','forest');
  await page.reload();
  await page.click('#gift-btn');
  await page.getByRole('button',{name:'Preview door 1',exact:true}).click();
  await expect(page.locator('.postcard:visible')).toHaveText('A Christmas wish');
  await page.click('.gift-row button');
  await expect(page.locator('.qr img')).toBeVisible();
  const link = await page.inputValue('[name=link]');
  await page.goto(link);
  await expect(page.locator('#panel .postcard')).toHaveText('A card for you!');
  await expect(page.locator('body')).toHaveAttribute('data-theme','forest');
});

test('a long gift can be read from the first line to the signature',async ({page})=>{
  await load(page,'date=2026-12-01&open=1'+gift({notes:['A line of verse\n'.repeat(17)],from:'Grandma'}));
  for (const [width,height] of [[375,667],[667,375]]) {
    await page.setViewportSize({width,height});
    await page.locator('#cap').evaluate(el=>el.scrollTop=0);
    await expect(page.locator('#title')).toBeInViewport();
    await page.locator('#cap').evaluate(el=>el.scrollTop=el.scrollHeight);
    await expect(page.locator('#note-from')).toBeInViewport();
    await expect(page.locator('#back')).toBeInViewport();
  }
});

test('pinch and reset the house without opening a door',async ({browser,baseURL})=>{
  const page = await browser.newPage({baseURL,hasTouch:true,viewport:{width:390,height:844}});
  try {
    await load(page,'date=2026-12-14');
    const session = await page.context().newCDPSession(page);
    const touch = (type, xs) => session.send('Input.dispatchTouchEvent',{
      type, touchPoints:xs.map((x,id)=>({x,y:420,id}))
    });
    await touch('touchStart',[155,235]);
    await touch('touchMove',[100,290]);
    await touch('touchEnd',[]);
    await expect(page.locator('#reset-view')).toBeVisible();
    await page.locator('#reset-view').tap();
    await expect(page.locator('#reset-view')).toBeHidden();
    await expect(page.locator('body')).not.toHaveClass(/focus/);
  } finally { await page.close(); }
});

for (const [width,height] of [[1280,720],[390,844]]) {
  test('house composition '+width,async ({page})=>{
    await page.setViewportSize({width,height});
    // Fixed snow and frame. Use fallback fonts in CI and allow small OS glyph differences.
    await page.route('https://fonts.googleapis.com/**',r=>r.abort());
    await page.addInitScript(()=>{
      let seed=87;
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    });
    await load(page,'date=2026-12-14&steps=1&shot');
    const sound = await page.locator('#sound').boundingBox();
    const titleRight = await page.locator('h1').evaluate(el=>{
      const range=document.createRange(); range.selectNodeContents(el); return range.getBoundingClientRect().right;
    });
    expect(titleRight).toBeLessThan(sound.x);
    await expect(page).toHaveScreenshot('house-'+width+'.png',{
      maxDiffPixelRatio:0.045, threshold:0.28, timeout:60000
    });
    // A decorative tree used to intercept clicks on Hamish's face.
    const [x,y] = width === 390 ? [306,641] : [939,627];
    await page.mouse.click(x,y);
    await expect(page.locator('#toast')).toContainText('Hamish');
    if (width === 1280) {
      await page.mouse.wheel(0,-700);
      await expect(page.locator('#reset-view')).toBeVisible();
      await page.click('#reset-view');
      await expect(page.locator('#reset-view')).toBeHidden();
    }
  });
}
