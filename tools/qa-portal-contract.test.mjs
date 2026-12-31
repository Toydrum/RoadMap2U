import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { reportUrl } from '../src/app/qa/vendor/qa/index.mjs';

const pages = JSON.parse(readFileSync(new URL('../src/app/qa/pages.json', import.meta.url), 'utf8'));
const origin = 'https://test.roadmap2u.com';
const portal = 'https://qa-test.zooberiahsystems.com';
const config = { enabled: true, origin, project: 'roadmap2u', portal, pages };

test('QA scope stays limited to the reviewed TEST screens', () => {
  assert.deepEqual(pages.map(({ id, path }) => [id, path]), [['home', '/'], ['settings', '/settings']]);
  for (const href of ['/', '/settings', '/account?qa=send', '/settings?qa=send#private', 'https://example.test/?qa=send']) {
    assert.equal(reportUrl(config, new URL(href, origin), 390), null);
  }
});

for (const [name, id] of [['landing', 'home'], ['settings', 'settings']]) {
  test('QA catalog matches the ' + name + ' template and emits only public aliases', () => {
    const template = new URL('../src/app/features/' + name + '/' + name + '.html', import.meta.url);
    const html = readFileSync(template, 'utf8');
    const anchors = Array.from(html.matchAll(/\bdata-qa-target="([^"]+)"/g), match => match[1]);
    const page = pages.find(entry => entry.id === id);
    assert.ok(anchors.length > 0);
    assert.equal(new Set(anchors).size, anchors.length);
    assert.deepEqual(anchors.sort(), page.controls.map(control => control.id).sort());
    const location = new URL(page.path + '?qa=send', origin);
    for (const target of ['page', ...anchors]) {
      const url = new URL(reportUrl(config, location, 390, target));
      assert.equal(url.origin + url.pathname, portal + '/report');
      assert.deepEqual([...url.searchParams].sort(), [
        ['page', id], ['project', config.project], ['target', target], ['width', '390'],
      ]);
    }
  });
}
