import { test, expect } from '@playwright/test';

const pairs = ['/', '/explore/', '/sme/', '/profile/', '/pro-bono/', '/process/', '/rules-and-ethics/', '/fees/', '/documents/', '/enquiries/'];
const englishRoutes = ['/mediation/', '/mediation/explore/', '/mediation/sme/', '/mediation/profile/', '/mediation/pro-bono/', '/mediation/process/', '/mediation/rules-and-ethics/', '/mediation/fees/', '/mediation/documents/', '/mediation/enquiries/', '/dispute-resolution/'];
const sinhalaRoutes = ['/si/mediation/', '/si/mediation/explore/', '/si/mediation/sme/', '/si/mediation/profile/', '/si/mediation/pro-bono/', '/si/mediation/process/', '/si/mediation/rules-and-ethics/', '/si/mediation/fees/', '/si/mediation/documents/', '/si/mediation/enquiries/', '/si/dispute-resolution/'];
const routes = [...new Set([...englishRoutes, ...sinhalaRoutes])].filter(x => x.startsWith('/mediation/') || x.startsWith('/si/mediation/'));

for (const suffix of pairs) {
  test('Bilingual mediation switch round-trip: ' + suffix, async ({page}) => {
    const en = '/mediation' + suffix;
    const si = '/si/mediation' + suffix;
    await page.goto(en);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    const toSi = page.locator('body a[hreflang="si"]').first();
    await expect(toSi).toHaveAttribute('href', si);
    await toSi.click();
    await expect(page).toHaveURL('http://127.0.0.1:8765' + si);
    await expect(page.locator('html')).toHaveAttribute('lang', 'si');
    const toEn = page.locator('body a[hreflang="en"]').first();
    await expect(toEn).toHaveAttribute('href', en);
    await toEn.click();
    await expect(page).toHaveURL('http://127.0.0.1:8765' + en);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
}

for (const route of routes) {
  test('Mediation submenu order: ' + route, async ({page}) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(route);
    const actual = await page.locator('#med-navigation a').evaluateAll(els => els.map(a => a.getAttribute('href')));
    expect(actual, route).toEqual(route.startsWith('/si/') ? sinhalaRoutes : englishRoutes);
    expect(errors).toEqual([]);
  });
  test('Mediation mobile viewport and menu: ' + route, async ({page}) => {
    await page.setViewportSize({width: 360, height: 800});
    const resp = await page.goto(route);
    expect(resp?.status()).toBe(200);
    const metrics = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(metrics[0], route).toBeLessThanOrEqual(metrics[1] + 1);
    const button = page.locator('button.med-mobile');
    if (await button.isVisible()) {
      await button.click();
      await expect(page.locator('#med-navigation')).toBeVisible();
    }
  });
}

for (const language of ['en', 'si']) {
  test('Quiz result and reset: ' + language, async ({page}) => {
    const url = language === 'si' ? '/si/mediation/explore/#assessment' : '/mediation/explore/#assessment';
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    const form = page.locator('#med-assessment');
    await expect(form).toBeVisible();
    for(let i = 0; i < 5; i++) await form.locator('input[name="q' + i + '"][value="yes"]').check();
    await form.locator('input[name="q5"][value="no"]').check();
    await form.locator('button[type="submit"]').click();
    await expect(page.locator('#assessment-result')).toBeVisible();
    expect((await page.locator('#assessment-result').innerText()).trim().length).toBeGreaterThan(15);
    await form.locator('button[type="reset"]').click();
    await expect(page.locator('#assessment-result')).toBeHidden();
    expect(errors).toEqual([]);
  });
}

test('Homepage directs to English and Sinhala assessment', async ({page}) => {
  await page.goto('/');
  await expect(page.locator('a[href="/mediation/explore/#assessment"]')).toBeVisible();
  await expect(page.locator('a[href="/si/mediation/explore/#assessment"]')).toBeVisible();
  await page.locator('a[href="/mediation/explore/#assessment"]').click();
  await expect(page.locator('#med-assessment')).toBeVisible();
  await expect(page.locator('body a[href="/si/mediation/explore/#assessment"]').first()).toBeVisible();
});

test('Eight published mediation PDFs can be served', async ({request}) => {
  const files = ['01_Mediation_Rules_V1.2.pdf','03_Pro_Bono_Mediation_Policy_V1.0.pdf','04_Privacy_and_Records_Policy_V1.0.pdf','05_Complaints_Procedure_V1.0.pdf','06_Request_for_Mediation_V1.0.pdf','19_Model_Mediation_Clauses_V1.0.pdf','20_Participant_Information_Guide_V1.0.pdf','21_Code_of_Ethics_and_Professional_Conduct_V1.0.pdf'];
  for (const file of files) {
    const res = await request.get('/mediation/pdfs/' + file);
    expect(res.status(), file).toBe(200);
    expect((await res.body()).byteLength, file).toBeGreaterThan(1000);
  }
});
