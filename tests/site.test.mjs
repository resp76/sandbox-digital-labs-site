import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = relative => readFileSync(path.join(root, relative), 'utf8');
const pages = {
  home: 'index.html',
  product: 'promptcept/index.html',
  support: 'promptcept/support/index.html',
  privacy: 'privacy/index.html',
  terms: 'promptcept/terms/index.html',
  siteTerms: 'terms/index.html',
  accessibility: 'accessibility/index.html',
  peekQr: 'peek-qr/index.html',
  tokenSaver: 'token-saver/index.html',
  peekQrPrivacy: 'peek-qr/privacy/index.html',
  peekQrTerms: 'peek-qr/terms/index.html',
  cleaningInvoice: 'cleaning-invoice/index.html',
  cleanBillPrivacy: 'cleaning-invoice/privacy/index.html',
  cleanBillSupport: 'cleaning-invoice/support/index.html',
};

function assertPage(relative, canonicalPath) {
  assert.ok(existsSync(path.join(root, relative)), `${relative} must exist`);
  const html = read(relative);
  assert.match(html, /<main\b[^>]*id="main"/i);
  assert.match(html, /<a\b[^>]*class="skip-link"[^>]*href="#main"/i);
  assert.match(html, new RegExp(`<link[^>]+rel="canonical"[^>]+href="https://sandboxdigitallabs\\.com${canonicalPath}"`, 'i'));
  assert.match(html, /Sandbox Digital Labs/);
  return html;
}

test('PromptCept product, support, privacy, and terms pages are public and complete', () => {
  const product = assertPage(pages.product, '/promptcept/');
  const support = assertPage(pages.support, '/promptcept/support/');
  const privacy = assertPage(pages.privacy, '/privacy/');
  const terms = assertPage(pages.terms, '/promptcept/terms/');

  assert.match(product, /From concept to prompt\./);
  assert.match(product, /ChatGPT/);
  assert.match(product, /Claude/);
  assert.match(product, /Gemini/);
  assert.match(product, /Grok/);
  assert.match(product, /href="\/promptcept\/support\/"/);
  assert.match(product, /href="\/privacy\/"/);
  assert.match(product, /href="\/promptcept\/terms\/"/);

  assert.match(support, /PromptCept support/);
  assert.match(support, /contact@sandboxdigitallabs\.com/);
  assert.match(support, /Delete All Saved Prompts/);
  assert.match(support, /export/i);
  assert.match(support, /import/i);
  assert.match(support, /Copy &amp; Open|Copy & Open/);

  assert.match(privacy, /No account/i);
  assert.match(privacy, /No analytics/i);
  assert.match(privacy, /stored locally/i);
  assert.match(privacy, /Android cloud backup/i);
  assert.match(privacy, /JSON export/i);
  assert.match(privacy, /third-party AI/i);
  assert.match(privacy, /Delete All Saved Prompts/);

  assert.match(terms, /as-is/i);
  assert.match(terms, /review generated prompts/i);
  assert.match(terms, /independent third-party services/i);
  assert.match(terms, /free and unlimited/i);
});

test('Peek QR page and its privacy policy are public, honest, and reachable', () => {
  const product = assertPage(pages.peekQr, '/peek-qr/');
  const privacy = assertPage(pages.peekQrPrivacy, '/peek-qr/privacy/');
  assert.match(product, /href="\/peek-qr\/privacy\/"/);
  assert.match(product, /id="support"/);
  assert.match(product, /contact@sandboxdigitallabs\.com/);
  // The check is heuristic; the page must never promise a site is safe.
  assert.match(product, /can’t promise a website is safe/);
  assert.match(privacy, /RevenueCat/);
  assert.match(privacy, /anonymous ID/);
  assert.match(privacy, /No advertising/);
  assert.match(privacy, /contact@sandboxdigitallabs\.com/);
  assert.match(privacy, /ML Kit/);
  assert.match(product, /href="\/peek-qr\/terms\/"/);
  const terms = assertPage(pages.peekQrTerms, '/peek-qr/terms/');
  assert.match(terms, /renew automatically/);
  assert.match(terms, /not a guarantee/);
  assert.match(read('sitemap.xml'), /peek-qr\/terms\//);
  const home = read(pages.home);
  assert.match(home, /<h2>Peek QR<\/h2>/, 'homepage products must list Peek QR');
  assert.match(home, /<h2>CleanBill<\/h2>[\s\S]*apps\.apple\.com\/app\/id6839294510/, 'homepage products must list CleanBill with its App Store link');
  assert.match(home, /href="\/peek-qr\/"/);
  assert.match(read('sitemap.xml'), /peek-qr\/privacy\//);
});

test('company homepage links to PromptCept and uses one monitored contact address', () => {
  const home = assertPage(pages.home, '/');
  assert.match(home, /href="\/promptcept\/"/);
  assert.match(home, /PromptCept/);
  assert.doesNotMatch(`${home}\n${read('script.js')}`, /hello@sandboxdigitallabs\.com/);
  assert.match(`${home}\n${read('script.js')}`, /contact@sandboxdigitallabs\.com/);
});

test('all local page, stylesheet, script, and favicon links resolve', () => {
  for (const relative of Object.values(pages)) {
    const html = read(relative);
    for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(?:https?:|mailto:|#|data:)/.test(href)) continue;
      const clean = href.split(/[?#]/)[0];
      const candidate = clean.startsWith('/')
        ? path.join(root, clean)
        : path.resolve(path.dirname(path.join(root, relative)), clean);
      const resolved = path.extname(candidate) ? candidate : path.join(candidate, 'index.html');
      assert.ok(existsSync(resolved), `${relative} has broken local link ${href}`);
    }
  }
});

test('the site states the shipped availability of PromptCept and links to the App Store', () => {
  const home = read(pages.home);
  const product = read(pages.product);
  // The listing went live 2026-08-29; "in testing" copy outlived the release
  // once already, so assert it cannot come back.
  for (const [name, html] of [['home', home], ['product', product]]) {
    assert.doesNotMatch(html, /currently in testing/i, name + ' must not claim the app is in testing');
    assert.doesNotMatch(html, /being prepared for/i, name + ' must not claim the app is unreleased');
    assert.match(html, /apps\.apple\.com\/us\/app\/promptcept\/id6802508418/, name + ' must link to the App Store');
    assert.ok(html.includes('href="https://play.google.com/store/apps/details?id=com.sandboxdigitallabs.promptcept"'), name + ' must link to Google Play');
    assert.doesNotMatch(html, /Android version is not yet released/i, name + ' must not claim Android is unreleased');
  }
  // Android shipped 2026-11-26.
  const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(product)[1];
  const data = JSON.parse(ld);
  assert.equal(data.operatingSystem, 'iOS, Android');
  assert.equal(data.downloadUrl, 'https://apps.apple.com/us/app/promptcept/id6802508418');
});

test('the site states the shipped availability of Peek QR and links to the App Store', () => {
  // The listing went live 2026-11-11; keep "coming soon" from outliving it.
  const listing = 'href="https://apps.apple.com/app/peek-qr-safe-code-scanner/id6831228174"';
  const product = read(pages.peekQr);
  for (const [name, html] of [['home', read(pages.home)], ['peek-qr', product]]) {
    assert.doesNotMatch(html, /coming soon/i, name + ' must not claim Peek QR is unreleased');
    assert.ok(html.includes(listing), name + ' must link to the Peek QR App Store listing');
    assert.ok(html.includes('href="https://play.google.com/store/apps/details?id=com.digitalsandboxlabs.qrscanner"'), name + ' must link to the Peek QR Google Play listing');
  }
  assert.match(product, /<meta name="apple-itunes-app" content="app-id=6831228174"/, 'peek-qr must carry the Smart App Banner');
});

test('legal and accessibility pages are published and cross-linked', () => {
  const privacy = read(pages.privacy);
  const siteTerms = assertPage(pages.siteTerms, '/terms/');
  const accessibility = assertPage(pages.accessibility, '/accessibility/');

  // The website's own processing must be covered, not just the app's.
  assert.match(privacy, /sets no cookies/i);
  assert.match(privacy, /contact form/i);
  assert.match(privacy, /Netlify/);
  assert.match(privacy, /rights/i);

  assert.match(siteTerms, /Sandbox Digital Labs LLC/);
  assert.match(siteTerms, /does not create a client relationship|not create a contract/i);
  assert.match(siteTerms, /as-is/i);

  assert.match(accessibility, /WCAG 2\.1/);
  assert.match(accessibility, /Level AA/);
  assert.match(accessibility, /contact@sandboxdigitallabs\.com/);

  // Every page must expose the legal entity and the three policy pages.
  for (const relative of Object.values(pages)) {
    const html = read(relative);
    assert.match(html, /Sandbox Digital Labs LLC/, relative + ' must name the legal entity');
    assert.match(html, /href="\/privacy\/"/, relative + ' must link to the privacy policy');
    assert.match(html, /href="\/terms\/"/, relative + ' must link to the terms');
    assert.match(html, /href="\/accessibility\/"/, relative + ' must link to the accessibility statement');
  }
});

test('the Content-Security-Policy hashes match the inline scripts actually shipped', async () => {
  const { createHash } = await import('node:crypto');
  const headers = read('_headers');
  const csp = /Content-Security-Policy: ([^\n]+)/.exec(headers)?.[1];
  assert.ok(csp, '_headers must define a Content-Security-Policy');
  assert.doesNotMatch(csp, /'unsafe-inline'/, "script-src must not fall back to 'unsafe-inline'");

  for (const relative of Object.values(pages)) {
    const html = read(relative);
    for (const [, body] of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
      const hash = 'sha256-' + createHash('sha256').update(body, 'utf8').digest('base64');
      assert.ok(csp.includes(hash), `${relative} has an inline script whose hash ${hash} is missing from the CSP`);
    }
  }
});

test('the old PromptCept privacy URL still resolves, because the App Store points at it', () => {
  const redirects = read('_redirects');
  assert.match(redirects, /\/promptcept\/privacy\/\s+\/privacy\/\s+301/);
});

test('the free cleaning invoice page is public, listed, and keeps typed data in the browser', () => {
  const html = assertPage(pages.cleaningInvoice, '/cleaning-invoice/');
  assert.match(html, /<h1>Free cleaning invoice template<\/h1>/);
  assert.match(read('sitemap.xml'), /cleaning-invoice\//);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/i, 'inline scripts would need a CSP hash');
  const js = read('cleaning-invoice/invoice.js');
  assert.doesNotMatch(js, /\bfetch\(|XMLHttpRequest|sendBeacon/, 'the invoice tool must not send data anywhere');
});

test('the CleanBill privacy policy is public, listed, and matches what the app does', () => {
  const privacy = assertPage(pages.cleanBillPrivacy, '/cleaning-invoice/privacy/');
  assert.match(read('sitemap.xml'), /cleaning-invoice\/privacy\//);
  assert.match(privacy, /stored only on your device/);
  assert.match(privacy, /No advertising/);
  assert.match(privacy, /App Store/);
  assert.match(privacy, /contact@sandboxdigitallabs\.com/);
  // The app pays through Apple only; naming a purchase SDK here would be wrong until one is added.
  assert.doesNotMatch(privacy, /RevenueCat/);
});

test('the CleanBill support page (the App Store Support URL) is public, listed, and reachable by email', () => {
  const support = assertPage(pages.cleanBillSupport, '/cleaning-invoice/support/');
  assert.match(read('sitemap.xml'), /cleaning-invoice\/support\//);
  assert.match(support, /mailto:contact@sandboxdigitallabs\.com\?subject=CleanBill%20support/);
  for (const answer of [/Restore purchases/, /Invoice again/, /Send reminder/, /never takes a cut/, /3 invoices or estimates are free/])
    assert.match(support, answer);
  assert.match(support, /href="\/cleaning-invoice\/privacy\/"/);
});


test('Token-Saver is listed with free Mac plugin metadata and install commands', () => {
  const html = assertPage(pages.tokenSaver, '/token-saver/');
  assert.match(read('sitemap.xml'), /https:\/\/sandboxdigitallabs\.com\/token-saver\//);
  assert.match(read(pages.home), /href="\/token-saver\/"/);
  assert.match(html, /Estimates from one user's 30 days of transcripts/);
  assert.match(html, /claude plugin install token-saver --marketplace resp76\/token-saver/);
  assert.match(html, /\/plugin install token-saver --marketplace resp76\/token-saver/);
  assert.match(html, /claude plugin marketplace update token-saver/);
  assert.match(html, /claude plugin update token-saver@token-saver/);
  assert.doesNotMatch(html, /\bstyle=|<script(?![^>]*type="application\/ld\+json"|[^>]*src=)/i);
  const data = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1]);
  assert.equal(data.operatingSystem, 'macOS');
  assert.equal(data.offers.price, '0');
  const imageUrl = 'https://sandboxdigitallabs.com/assets/token-saver-og.png';
  for (const attribute of ['property="og:image"', 'name="twitter:image"']) {
    assert.ok(html.includes(`<meta ${attribute} content="${imageUrl}" />`));
  }
  assert.match(html, /<meta name="twitter:card" content="summary_large_image"/);
  assert.match(html, /<meta property="og:image:width" content="1200"/);
  assert.match(html, /<meta property="og:image:height" content="630"/);
  for (const attribute of ['property="og:image:alt"', 'name="twitter:image:alt"']) {
    assert.ok(new RegExp(`<meta ${attribute} content="[^">]+"`).test(html));
  }
  const imagePath = path.join(root, 'assets/token-saver-og.png');
  assert.ok(existsSync(imagePath));
  const png = readFileSync(imagePath);
  assert.deepEqual(png.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  assert.equal(png.readUInt32BE(8), 13);
  assert.equal(png.toString('ascii', 12, 16), 'IHDR');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  for (const organization of [data.author, data.publisher]) {
    assert.equal(organization['@type'], 'Organization');
    assert.equal(organization.name, 'Sandbox Digital Labs');
    assert.equal(organization.url, 'https://sandboxdigitallabs.com/');
    assert.deepEqual(organization.sameAs, ['https://github.com/resp76']);
  }
  assert.equal(data.url, 'https://github.com/resp76/token-saver');
  assert.equal(data.codeRepository, 'https://github.com/resp76/token-saver');
});

test('CleanBill has its release banner, official badge and Smart App Banner', () => {
  const html = read(pages.cleaningInvoice);
  const band = /<section class="section product-band">([\s\S]*?)<\/section>/.exec(html)?.[1];
  assert.ok(band);
  assert.match(html, /<meta name="apple-itunes-app" content="app-id=6839294510">/);
  assert.match(band, /Now on the App Store/);
  assert.match(band, /Invoice from your phone before you leave the job/);
  assert.equal([...band.matchAll(/<li>/g)].length, 6);
  assert.match(band, /3 free, then \$5\.99 a month or \$39\.99 a year\./);
  assert.match(band, /href="https:\/\/apps\.apple\.com\/app\/id6839294510" aria-label="Download CleanBill on the App Store"/);
  assert.match(band, /<img src="\/cleaning-invoice\/app-store-badge\.svg" alt="Download on the App Store" height="48">/);
  assert.match(read('cleaning-invoice/app-store-badge.svg'), /<title>Download_on_the_App_Store_Badge_US-UK_RGB_blk_4SVG_092917<\/title>/);
  assert.doesNotMatch(html, /coming soon|free app|recurring|Tell me when it launches/i);
  assert.match(html, /It’s free, there’s no sign-up/);
});
