// Offline acceptance. Every request is intercepted, including host and portal lookalikes.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { webkit } from 'playwright-core';
import { launchPage, newProbePage, ok } from './lib/harness.mjs';

const origin = 'https://test.roadmap2u.com';
const portal = 'https://qa-test.zooberiahsystems.com';
const pages = JSON.parse(readFileSync('src/app/qa/pages.json', 'utf8'));
const root = resolve('dist/qa-portal/browser');
const assertBuilt = (dir) => assert.ok(existsSync(resolve(dir, 'index.html')), 'Build the app before exercising QA.');
assertBuilt(root);

async function serve(route, dir) {
  const request = route.request();
  const url = new URL(request.url());
  if (![origin, 'https://another.example.test'].includes(url.origin)) return route.abort();
  if (url.pathname.startsWith('/api/')) {
    return route.fulfill({ status: 404, json: {} });
  }
  const path = request.isNavigationRequest() ? 'index.html' : url.pathname.slice(1);
  const file = resolve(dir, path);
  if (!file.startsWith(dir + sep) || !existsSync(file) || !statSync(file).isFile()) {
    return route.fulfill({ status: 404, body: '' });
  }
  return route.fulfill({ path: file });
}

async function exercise(width) {
  const mobile = width < 600;
  const viewport = { width, height: 860 };
  const options = { serviceWorkers: 'block', hasTouch: mobile, isMobile: mobile };
  const probe = { commercialAccess: false, contextOptions: options };
  const { browser, page } = process.argv.includes('--webkit')
    ? await newProbePage(await webkit.launch(), viewport, probe)
    : await launchPage(viewport, probe);
  try {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.name));
    page.setDefaultTimeout(15000);
    let dir = root;
    await page.route('**/*', (route) => serve(route, dir));
    const launcher = page.locator('[data-zoo-qa-launcher]');
    const shadow = (selector) => launcher.locator(selector);
    const open = async (href) => {
      await page.goto(href, { waitUntil: 'load' });
      await page.locator('app-root [data-qa-target="hero"]').waitFor();
    };
    dir = resolve('dist/roadmap2u/browser');
    assertBuilt(dir);
    await open(origin + '/?qa=send');
    assert.equal(await launcher.count(), 0);
    dir = root;
    for (const href of [origin + '/', origin + '/?qa=send&qa=send', origin + '/?qa=send#more',
      origin + '/?qa=send&extra=private', 'https://another.example.test/?qa=send']) {
      await open(href);
      assert.equal(await launcher.count(), 0);
    }
    for (const entry of pages) {
      await page.goto(origin + entry.path + '?qa=send', { waitUntil: 'load' });
      await shadow('#launch').waitFor();
      assert.equal(await launcher.count(), 1);
      const first = entry.controls[0].id;
      const target = page.locator('[data-qa-target="' + first + '"]');
      await target.waitFor();
      await target.scrollIntoViewIfNeeded();
      await shadow('#launch').click();
      for (const control of entry.controls) {
        const el = page.locator('[data-qa-target="' + control.id + '"]');
        assert.equal(await el.count(), 1, entry.id + ' / ' + control.id);
        await shadow('#element').selectOption(control.id);
        const url = new URL(await shadow('dialog a').getAttribute('href'));
        assert.equal(url.origin, portal);
        assert.equal(url.pathname, '/report');
        assert.deepEqual(Object.fromEntries(url.searchParams), {
          project: 'roadmap2u', page: entry.id, target: control.id, width: String(width),
        });
      }
      await shadow('dialog button').filter({ hasText: 'Señalar' }).click();
      await target.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
      await target.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const box = await target.boundingBox();
      const x = Math.round(box.x + box.width / 2);
      const y = Math.round(box.y + box.height / 2);
      if (mobile) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await shadow('dialog a').waitFor();
      const link = new URL(await shadow('dialog a').getAttribute('href'));
      assert.equal(link.searchParams.get('target'), first);
      assert.ok(link.searchParams.has('pinX') && link.searchParams.has('pinY'));
      assert.equal(await shadow('dialog a').getAttribute('referrerpolicy'), 'no-referrer');
      await shadow('dialog button').filter({ hasText: 'Cerrar' }).click();
      if (entry.id === 'settings') {
        const report = page.locator('a.guide-link[href*="qa-test."]');
        const url = new URL(await report.getAttribute('href'));
        assert.equal(url.searchParams.get('page'), 'settings');
        assert.equal(url.searchParams.get('target'), 'page');
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
    }
    await page.locator('a[href="/guide"]').first().click();
    await page.waitForURL(origin + '/guide');
    assert.equal(await launcher.count(), 0);
    await page.goto(origin + '/settings', { waitUntil: 'load' });
    await page.locator('a.guide-link[href*="docs.google.com/forms"]').waitFor();
    assert.equal(await launcher.count(), 0);
    assert.deepEqual(errors, []);
    ok('QA portal ' + width, true);
  } finally {
    await browser.close();
  }
}

for (const width of [1440, 390]) await exercise(width);
