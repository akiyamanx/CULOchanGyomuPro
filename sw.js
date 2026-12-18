// ==========================================
// CULOchan業務Pro — Service Worker v6.0
// CACHE_NAMEはデプロイごとにインクリメントすること！
// v4.3〜v5.2 (2026-04) 旧本番の履歴は git log を参照
// v6.0 2026-10-28 - お試し版(写真入りバックアップ・Drive共有・ETC・依頼書取込)を本番へ統合
//   - 認証付きGoogle通信(accounts.google.com / *.googleapis.com など)と非GETは一切キャッシュしない
//   - キャッシュ対象は自サイトの静的ファイルと、既知のCDN(cdnjs・Googleフォント)のみ
//   - お試し版の置き場所(/preview/)は触らない
//   - ASSETSは実在するファイルだけ(tests/sw-assets.test.cjs が検査する)
// ==========================================

// v6.1 2026-10-31 - 本番リリース(release-20261031)。旧本番 gyomupro-v44 は有効化時に削除される
// v7.0 2026-11-04 - 本番リリース(release-20261104)。リストタップで地図へ、地図なし情報カード、担当者・フィルター表示、途中から/途中まで高速(IC指定)
// v88 2026-11-20 - スキャンPDF取り込み、四隅・辺のトリミング、会社名候補
// v89 - 駐車場の入口と精算画面の区切りを整理
// v91 - 訪問日アイコンと完了表示、精算・同期・添付の保護
// v92 - 今日の訪問、同期表示、機番の履歴、現場単位のピン
// v93 - DP-400月次リストの原本を端末内に残して「原本を見る」で表示（全体表示・拡大縮小）
// v94 - メール読み込みの失敗を理由別に案内し、原本判定の例外で取り込みを止めない
// v101 - 起動時に COCOMI CORE オープニングを表示（オープニング4ファイルをキャッシュ）。保存・Gmail取り込み・連携の起動処理は変更なし
// v102 - 起動オープニングに音（タップしてはじめる／音なしではじめる・設定に「はじめの音」）。保存・Gmail取り込み・連携の起動処理は変更なし
const CACHE_NAME = 'gyomupro-v106';
// 本番の古いキャッシュだけ消す。同じオリジンのお試し版のキャッシュ(gyomupro-stg-)は消さない
function ownCache(name) {
    return name.startsWith('gyomupro-') && !name.startsWith('gyomupro-stg-');
}
const ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './shared/app-profile.js',
    './shared/app-storage.js',
    './opening.css',
    './opening.js',
    './opening-scene.js',
    './opening-audio.js',
    './icons/icon-192.png',
    './styles/common.css',
    './styles/receipt.css',
    './styles/expense.css',
    './styles/parking.css',
    './styles/parking-workflow.css',
    './styles/map/map-styles.css',
    './styles/map/map-expense-styles.css',
    './styles/map/route-order-styles.css',
    './styles/map/workspace-styles.css',
    './styles/workflow.css',
    './styles/map-workspace.css',
    './styles/settings.css',
    './styles/request-import.css',
    './styles/mail-box.css',
    './styles/dp400-original.css',
    './styles/etc-workflow.css',
    './shared/settings-panel.js',
    './shared/app-core.js',
    './receipt/receipt-image-utils.js',
    './receipt/receipt-scanner.js',
    './receipt/receipt-photo-geometry.js',
    './receipt/receipt-photo.js',
    './expense/expense-import.js',
    './expense/xlsx-lite.js',
    './shared/pdf-renderer.js',
    './expense/expense-draft-store.js',
    './expense/daily-draft.js',
    './expense/daily-draft-drive.js',
    './expense/daily-draft-ui.js',
    './expense/receipt-photo-sync.js',
    './expense/receipt-photo-drive.js',
    './expense/receipt-photo-sync-ui.js',
    './expense/expense-draft-receipts.js',
    './expense/visit-picker.js',
    './expense/expense-manager.js',
    './expense/expense-pdf.js',
    './expense/expense-etc.js',
    './expense/parking-idb.js',
    './expense/parking-document.js',
    './expense/parking-manager.js',
    './expense/visit-name-directory.js',
    './expense/parking-scan-geometry.js',
    './expense/parking-scan.js',
    './expense/receipt-crop.js',
    './expense/receipt-crop-editor.js',
    './expense/parking-pdf.js',
    './map/map-data-storage.js',
    './map/v1-converter.js',
    './map/request-parser.js',
    './map/request-reader.js',
    './map/request-month.js',
    './map/request-classifier.js',
    './map/mf-dedupe.js',
    './map/equipment-history.js',
    './map/equipment-history-ui.js',
    './map/mail-box.js',
    './map/mail-ledger-sync.js',
    './map/mail-ledger-drive.js',
    './map/data-sync.js',
    './map/data-sync-ui.js',
    './map/gmail-transport.js',
    './map/gmail-source.js',
    './map/gmail-import.js',
    './map/dp400-original.js',
    './map/dp400-original-ui.js',
    './map/gmail-senders.js',
    './map/mail-box-demo.js',
    './map/mail-gmail-links.js',
    './shared/google-connect.js',
    './map/mail-box-ui.js',
    './map/request-import.js',
    './map/geocode-guard.js',
    './map/route-pin-style.js',
    './map/today-visits.js',
    './map/site-pins.js',
    './map/map-core.js',
    './map/google-calendar-data.js',
    './map/google-visit-calendar.js',
    './map/visit-planner.js',
    './map/map-workspace.js',
    './map/route-list-pdf.js',
    './map/result-map.js',
    './map/route-manager.js',
    './map/map-expense-form.js',
    './map/route-order.js',
    './map/ic-kanto.js',
    './map/highway-segments.js',
    './map/segment-dialog.js',
    './map/distance-calc.js',
    './map/ui-actions.js',
    './map/gcal-panel.js',
    './expense/parking-matcher.js',
    './expense/etc-document.js',
    './expense/etc-journey.js',
    './expense/etc-store.js',
    './expense/etc-reader.js',
    './expense/etc-view.js',
    './expense/etc-workflow.js',
    './expense/etc-proof-drive.js',
    './expense/etc-proof-sync.js',
    './shared/workflow-ui.js',
    './shared/backup-format.js',
    './shared/backup-store.js',
    './shared/drive-graph.js',
    './shared/drive-transfer.js',
    './shared/transfer-ui.js'
];

// ネットワークを通さずSWを素通りさせるホスト(認証情報や個人データが乗る通信)
const BYPASS_HOSTS = [
    'accounts.google.com',
    'apis.google.com',
    'oauth2.googleapis.com',
    'www.googleapis.com',
    'content.googleapis.com',
    'generativelanguage.googleapis.com',
    'maps.googleapis.com',
    'calendar.google.com'
];
// キャッシュしてよい外部ホスト(認証なしの静的配信のみ)
const CACHEABLE_HOSTS = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

function shouldHandle(request) {
    if (request.method !== 'GET') return false;
    if (request.headers && request.headers.has && (request.headers.has('Authorization') || request.headers.has('Range'))) return false;
    let url;
    try { url = new URL(request.url); } catch (e) { return false; }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
    if (BYPASS_HOSTS.includes(url.hostname)) return false;
    if (url.hostname.endsWith('.googleapis.com') && url.hostname !== 'fonts.googleapis.com') return false;
    if (url.origin === self.location.origin) return !url.pathname.includes('/preview/');
    return CACHEABLE_HOSTS.includes(url.hostname);
}

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            // 1件の取得失敗でインストール全体が止まらないように個別に追加する
            .then(cache => Promise.allSettled(ASSETS.map(path => cache.add(new Request(path, { cache: 'reload' })))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys.filter(k => ownCache(k) && k !== CACHE_NAME)
                    .map(k => caches.delete(k))
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    const request = event.request;
    if (!shouldHandle(request)) return;
    const sameOrigin = new URL(request.url).origin === self.location.origin;

    event.respondWith(
        // 自サイトのファイルはブラウザのHTTPキャッシュに頼らず、毎回サーバーに確認する(古い画面が残らないように)
        fetch(sameOrigin ? new Request(request, { cache: 'no-cache' }) : request)
            .then(response => {
                if (response.ok && response.type !== 'opaque') {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(request, clone)).catch(() => {});
                }
                return response;
            })
            .catch(async () => {
                // オフライン時: 同じURL、?v=の違いは無視、画面の移動は index.html
                const cached = await caches.open(CACHE_NAME).then(c => c.match(request, { ignoreSearch: true }));
                if (cached) return cached;
                if (request.mode === 'navigate') {
                    const page = await caches.open(CACHE_NAME).then(c => c.match('./index.html'));
                    if (page) return page;
                }
                return Response.error();
            })
    );
});
