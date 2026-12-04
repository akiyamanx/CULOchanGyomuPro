const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('ヘッダーとタイトルは COCOMI業務Pro（Cマークとシリーズ名、お試し表記なし）', () => {
    const html = read('index.html');
    const header = html.slice(html.indexOf('<header class="app-header">'), html.indexOf('</header>') + 9);
    assert.match(header, /aria-label="COCOMI WORKS SERIES"/);
    assert.match(header, /COCOMI WORKS<span class="mg-series-sub">SERIES<\/span>/);
    assert.match(header, /class="brand-mark" aria-hidden="true">C</);
    assert.match(header, /<h1 class="app-title">COCOMI<span class="accent">業務<\/span>Pro<\/h1>/);
    assert.match(html, /<title>COCOMI業務Pro<\/title>/);
    assert.match(html, /<meta name="apple-mobile-web-app-title" content="COCOMI業務">/);
    assert.doesNotMatch(html, /<title>CULOchan業務Pro<\/title>/);
    assert.doesNotMatch(header, /CULOchan/);
    const head = html.slice(html.indexOf('<head>'), html.indexOf('</head>') + 7);
    assert.doesNotMatch(head, /お試し/);
    assert.doesNotMatch(header, /お試し/);
});

test('本番マニフェストは表示名だけ変え、開始URLは変えていない', () => {
    const m = JSON.parse(read('manifest.json'));
    assert.equal(m.name, 'COCOMI業務Pro');
    assert.equal(m.short_name, 'COCOMI業務');
    assert.equal(m.start_url, './index.html');
    assert.equal(m.id, undefined);
    assert.equal(m.scope, undefined);
    assert.doesNotMatch(JSON.stringify(m), /お試し/);
});

test('シリーズ名の字間は他アプリと同じ（ヘッダー用の色だけ別）', () => {
    const css = read('styles/workflow.css');
    assert.match(css, /\.app-header \.mg-series[^}]*letter-spacing:\s*\.16em/);
    assert.match(css, /\.app-header \.mg-series-sub[^}]*letter-spacing:\s*\.18em/);
    assert.match(css, /color:\s*#7ed4d6/);
    assert.match(css, /color:\s*#a8c0cc/);
    assert.match(css, /\.brand-text \{[^}]*flex:\s*0 1 auto/);
});

test('本番のSWキャッシュ名を進め、お試し版のキャッシュは消さない', () => {
    const sw = read('sw.js');
    assert.match(sw, /const CACHE_NAME = 'gyomupro-v100';/);
    assert.doesNotMatch(sw, /gyomupro-v99'/);
    assert.match(sw, /!name\.startsWith\('gyomupro-stg-'\)/);
});
