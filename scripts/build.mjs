import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { PUBLISHED_LOCALES, SITE_BASE_PATH, SITE_ORIGIN, content, faqHeading } from '../src/locales.mjs';
import { interactive } from '../src/interactive.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appRoot = path.resolve(root, process.env.CURIO_APP_ROOT || '../../vibe/curio_app');
const templatePath = path.join(root, 'index.html');
const sourceScriptPath = path.join(root, 'script.js');
const cu5ManifestPath = path.join(appRoot, 'l10n-pipeline/screenshots/cu5-manifest.json');

const BASELINE_HASHES = {
  'index.html': 'a420d45c1880dcca90aff6b0a65d8ea7d929fdd7945e2cf059d4eae96cd93e07',
  'style.css': '0d4cedb82eece84190b159f0fd871566817b619a975e0e2de1cd9fdf77ac304c',
  'script.js': 'e37b0571c9f5894fac335d1f1e0504341f258997e98236611a6bc347af9c3918',
  'assets/app-store-badge.svg': '25178aeef6eb6b83b96f5f2d004eda3bffbb37122de64afbaef7107b384a4132',
  'assets/google-play-badge.svg': '53407f55fb2ab5b0790b84927f142aaa6e76247ac52122dd528f9a0551db7619',
  'assets/screenshots/en/hero.png': '5ef319d583c54051cbcd81e8b8814d2478ece6d4a46d887ff376883baf2f8055',
  'assets/screenshots/es/hero.png': 'afddada7c48d9b458a64d548a61c6f4eb91ad55d785005bd69da802a971a3e4f',
};

const LANGUAGE_LABELS = {
  en: 'Language', es: 'Idioma', fr: 'Langue', 'pt-BR': 'Idioma', id: 'Bahasa', tr: 'Dil',
  de: 'Sprache', it: 'Lingua', pl: 'Język', ja: '言語', ko: '언어',
};

const SKIP_LABELS = {
  en: 'Skip to main content', es: 'Saltar al contenido principal', fr: 'Aller au contenu principal',
  'pt-BR': 'Ir para o conteúdo principal', id: 'Lewati ke konten utama', tr: 'Ana içeriğe geç',
  de: 'Zum Hauptinhalt springen', it: 'Vai al contenuto principale', pl: 'Przejdź do treści głównej',
  ja: 'メインコンテンツへ移動', ko: '본문으로 건너뛰기',
};

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function assertBaseline() {
  for (const [relative, expected] of Object.entries(BASELINE_HASHES)) {
    const actual = sha256(path.join(root, relative));
    if (actual !== expected) throw new Error(`Protected baseline changed: ${relative}\nexpected ${expected}\nactual   ${actual}`);
  }
}

function extractOriginalInteractive(script) {
  const demoMatch = script.match(/var demoData = (\{[\s\S]*?\n  \});\n\n  \/\/ ─── Tones Data/);
  const toneMatch = script.match(/var tonesData = (\{[\s\S]*?\n  \});\n\n  \/\/ ─── Interactive Demo/);
  if (!demoMatch || !toneMatch) throw new Error('Could not read original EN/ES interactive content.');
  return {
    demos: vm.runInNewContext(`(${demoMatch[1]})`),
    tones: vm.runInNewContext(`(${toneMatch[1]})`),
  };
}

function localeUrl(locale) {
  return `${SITE_ORIGIN}${SITE_BASE_PATH}/${locale.route}/`;
}

function languageOptions(current) {
  return PUBLISHED_LOCALES.map((locale) => {
    const selected = locale.tag === current.tag ? ' selected' : '';
    return `            <option value="${escapeHtml(locale.tag)}" data-url="../${locale.route}/"${selected}>${escapeHtml(locale.label)}</option>`;
  }).join('\n');
}

function footerLocaleLinks(current) {
  return PUBLISHED_LOCALES.map((locale) => {
    const active = locale.tag === current.tag ? ' active' : '';
    const aria = locale.tag === current.tag ? ' aria-current="page"' : '';
    return `          <a href="../${locale.route}/" class="footer__lang-link${active}" hreflang="${locale.tag}" lang="${locale.tag}"${aria}>${escapeHtml(locale.label)}</a>`;
  }).join('\n');
}

function alternateTags(current) {
  const tags = PUBLISHED_LOCALES.map((locale) => `  <link rel="alternate" hreflang="${locale.tag}" href="${localeUrl(locale)}">`);
  tags.push(`  <link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}${SITE_BASE_PATH}/">`);
  return tags.join('\n');
}

function ogAlternates(current) {
  return PUBLISHED_LOCALES.filter((locale) => locale.tag !== current.tag)
    .map((locale) => `  <meta property="og:locale:alternate" content="${locale.ogLocale}">`)
    .join('\n');
}

function faqMarkup(locale, localeContent) {
  const [title, subtitle] = faqHeading[locale.tag];
  const items = localeContent.faq.map(([question, answer]) => `        <details class="faq__item">
          <summary class="faq__question">${escapeHtml(question)}</summary>
          <p class="faq__answer">${escapeHtml(answer)}</p>
        </details>`).join('\n');
  return `  <!-- FAQ -->
  <section class="section" id="faq">
    <div class="container">
      <div class="section__center">
        <div class="section__label reveal">FAQ</div>
        <h2 class="section__title reveal">${escapeHtml(title)}</h2>
        <p class="section__subtitle reveal">${escapeHtml(subtitle)}</p>
      </div>
      <div class="faq reveal">
${items}
      </div>
    </div>
  </section>

`;
}

function schemaGraph(locale, localeContent, canonical, ogImage, screenshot) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'MobileApplication',
        '@id': `${canonical}#app`,
        name: 'Curio',
        url: canonical,
        description: localeContent.metaDescription,
        applicationCategory: 'EducationalApplication',
        operatingSystem: ['iOS', 'Android'],
        inLanguage: locale.tag,
        image: ogImage,
        screenshot,
        downloadUrl: [localeContent.store.appleUrl, localeContent.store.googleUrl],
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      {
        '@type': 'FAQPage',
        '@id': `${canonical}#faq`,
        inLanguage: locale.tag,
        mainEntity: localeContent.faq.map(([question, answer]) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      },
    ],
  };
}

function buildHead(locale, localeContent, canonical, ogImage, screenshot, imageDimensions) {
  const schema = JSON.stringify(schemaGraph(locale, localeContent, canonical, ogImage, screenshot)).replaceAll('<', '\\u003c');
  const cjkFont = locale.tag === 'ja'
    ? '  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600&display=swap" rel="stylesheet">\n'
    : locale.tag === 'ko'
      ? '  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600&display=swap" rel="stylesheet">\n'
      : '';
  return `  <title>${escapeHtml(localeContent.metaTitle)}</title>
  <meta name="description" content="${escapeHtml(localeContent.metaDescription)}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <meta name="theme-color" content="#F6F2EC">
  <link rel="canonical" href="${canonical}">
${alternateTags(locale)}

  <!-- Safari Smart App Banner -->
  <meta name="apple-itunes-app" content="app-id=6760915812">

  <!-- Open Graph -->
  <meta property="og:title" content="${escapeHtml(localeContent.metaTitle)}">
  <meta property="og:description" content="${escapeHtml(localeContent.ogDescription)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:width" content="${imageDimensions.width}">
  <meta property="og:image:height" content="${imageDimensions.height}">
  <meta property="og:image:alt" content="${escapeHtml(localeContent.ogImageAlt)}">
  <meta property="og:site_name" content="Curio">
  <meta property="og:locale" content="${locale.ogLocale}">
${ogAlternates(locale)}

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(localeContent.metaTitle)}">
  <meta name="twitter:description" content="${escapeHtml(localeContent.ogDescription)}">
  <meta name="twitter:image" content="${ogImage}">
  <meta name="twitter:image:alt" content="${escapeHtml(localeContent.ogImageAlt)}">

  <script type="application/ld+json">${schema}</script>

${cjkFont}`;
}

function copyApprovedAssets(cu5Manifest) {
  const audit = {
    schemaVersion: 1,
    sourceManifest: path.relative(appRoot, cu5ManifestPath),
    sourceManifestSha256: sha256(cu5ManifestPath),
    generatedAt: cu5Manifest.generatedAt,
    protectedBaseline: BASELINE_HASHES,
    assets: [],
  };
  fs.mkdirSync(path.join(root, 'assets/screenshots'), { recursive: true });
  fs.mkdirSync(path.join(root, 'assets/og'), { recursive: true });
  for (const locale of PUBLISHED_LOCALES) {
    if (locale.tag === 'en' || locale.tag === 'es') {
      audit.assets.push({
        locale: locale.tag,
        kind: 'hero',
        source: `assets/screenshots/${locale.assetLocale}/hero.png`,
        output: `assets/screenshots/${locale.assetLocale}/hero.png`,
        sha256: sha256(path.join(root, `assets/screenshots/${locale.assetLocale}/hero.png`)),
        frozen: true,
      });
      continue;
    }
    const framed = cu5Manifest.framedSources.find((item) => item.locale === locale.assetLocale && item.device === 'phone' && item.slide === 1);
    const feature = cu5Manifest.featureGraphics.find((item) => item.locale === locale.assetLocale);
    if (!framed || !feature) throw new Error(`CU5 assets missing for ${locale.tag}`);
    const heroOutput = path.join(root, 'assets/screenshots', locale.assetLocale, 'hero.png');
    const ogOutput = path.join(root, 'assets/og', `${locale.assetLocale}.png`);
    fs.mkdirSync(path.dirname(heroOutput), { recursive: true });
    fs.copyFileSync(path.join(appRoot, framed.path), heroOutput);
    fs.copyFileSync(path.join(appRoot, feature.output.path), ogOutput);
    if (sha256(heroOutput) !== framed.sha256) throw new Error(`Hero hash mismatch for ${locale.tag}`);
    if (sha256(ogOutput) !== feature.output.sha256) throw new Error(`OG hash mismatch for ${locale.tag}`);
    audit.assets.push(
      { locale: locale.tag, kind: 'hero', source: framed.path, output: path.relative(root, heroOutput), sha256: framed.sha256, frozen: false },
      { locale: locale.tag, kind: 'og', source: feature.output.path, output: path.relative(root, ogOutput), sha256: feature.output.sha256, frozen: false },
    );
  }
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs/cu5-assets.json'), `${JSON.stringify(audit, null, 2)}\n`);
}

function buildLocale(locale, template, sourceInteractive) {
  const localeContent = content[locale.tag];
  if (!localeContent) throw new Error(`Missing content for ${locale.tag}`);
  let html = template;
  const pairRegex = /<span class="lang-en">([\s\S]*?)<\/span>\s*<span class="lang-es">([\s\S]*?)<\/span>/g;
  const pairs = [...template.matchAll(pairRegex)];
  if (pairs.length !== 39) throw new Error(`Template bilingual pair count changed: ${pairs.length}`);
  const translated = locale.tag === 'en'
    ? pairs.map((pair) => pair[1])
    : locale.tag === 'es'
      ? pairs.map((pair) => pair[2])
      : localeContent.html;
  if (!translated || translated.length !== pairs.length) throw new Error(`Expected 39 localized fields for ${locale.tag}`);
  let index = 0;
  html = html.replace(pairRegex, () => `<span>${translated[index++]}</span>`);

  const canonical = localeUrl(locale);
  const isLegacyOg = locale.tag === 'en' || locale.tag === 'es';
  const ogImage = isLegacyOg
    ? `${SITE_ORIGIN}${SITE_BASE_PATH}/assets/og-image.png`
    : `${SITE_ORIGIN}${SITE_BASE_PATH}/assets/og/${locale.assetLocale}.png`;
  const screenshot = `${SITE_ORIGIN}${SITE_BASE_PATH}/assets/screenshots/${locale.assetLocale}/hero.png`;
  const dimensions = isLegacyOg ? { width: 1200, height: 630 } : { width: 1024, height: 500 };
  const head = buildHead(locale, localeContent, canonical, ogImage, screenshot, dimensions);
  html = html.replace(/  <title>[\s\S]*?<\/script>\n\n  <!-- Fonts -->|  <title>[\s\S]*?  <!-- Fonts -->/, `${head}\n  <!-- Fonts -->`);
  html = html.replace('<html lang="en">', `<html lang="${locale.tag}">`);
  html = html.replace('<link rel="stylesheet" href="style.css">', '<link rel="stylesheet" href="../style.css">\n  <link rel="stylesheet" href="../localized.css">');
  html = html.replaceAll('src="assets/', 'src="../assets/');
  html = html.replaceAll('href="assets/', 'href="../assets/');
  if (locale.tag !== 'en' && locale.tag !== 'es') {
    html = html.replace(/(<h1 class="hero__title hero-enter hero-enter-2">)\s*[\s\S]*?(<\/h1>)/, `$1\n          <span>${localeContent.heroTitle}</span>\n        $2`);
  }
  html = html.replaceAll('&family=Plus+Jakarta+Sans', '&amp;family=Plus+Jakarta+Sans');
  html = html.replaceAll('&display=swap', '&amp;display=swap');
  html = html.replaceAll('English & Spanish', 'English &amp; Spanish');
  html = html.replace('<body>', `<body>\n  <a class="skip-link" href="#main-content">${escapeHtml(SKIP_LABELS[locale.tag])}</a>`);
  html = html.replace('  <!-- HERO -->', '  <main id="main-content">\n\n  <!-- HERO -->');
  html = html.replace('  <!-- FOOTER -->', '  </main>\n\n  <!-- FOOTER -->');

  html = html.replace(/        <div class="lang-toggle">[\s\S]*?        <\/div>\n        <button class="nav__cta"/, `        <div class="lang-toggle locale-picker">
          <select class="locale-picker__select" id="locale-select" aria-label="${escapeHtml(LANGUAGE_LABELS[locale.tag])}">
${languageOptions(locale)}
          </select>
        </div>
        <button class="nav__cta"`);

  html = html.replace(/          <img src="\.\.\/assets\/screenshots\/en\/hero\.png"[\s\S]*?<img src="\.\.\/assets\/screenshots\/es\/hero\.png"[^>]*>/, `          <img src="../assets/screenshots/${locale.assetLocale}/hero.png" alt="${escapeHtml(localeContent.screenshotAlt)}" width="1358" height="2906" loading="eager" fetchpriority="high" decoding="async">`);
  html = html.replaceAll('alt="Download on the App Store"', `alt="${escapeHtml(localeContent.appleBadgeAlt)}"`);
  html = html.replaceAll('alt="Get it on Google Play"', `alt="${escapeHtml(localeContent.googleBadgeAlt)}"`);
  html = html.replace('<button class="demo__btn" id="demo-btn">', '<button class="demo__btn" id="demo-btn" aria-controls="demo-facts">');
  html = html.replace('<div class="demo__facts" id="demo-facts"></div>', '<div class="demo__facts" id="demo-facts" role="status" aria-live="polite" aria-atomic="false"></div>');
  html = html.replace(/(<button class="tones__tab(?: active)?" data-tone="([^"]+)")>/g, (_match, start, tone) => `${start} aria-pressed="${tone === 'curious' ? 'true' : 'false'}">`);

  html = html.replace(/        <div class="footer__links">[\s\S]*?        <\/div>\n      <\/div>\n      <div class="footer__bottom">/, `        <div class="footer__links">
          <a href="${localeContent.legal.privacyUrl}" class="footer__link" target="_blank" rel="noopener">${escapeHtml(localeContent.legal.privacyLabel)}</a>
          <a href="${localeContent.legal.termsUrl}" class="footer__link" target="_blank" rel="noopener">${escapeHtml(localeContent.legal.termsLabel)}</a>
          <a href="${localeContent.supportUrl}" class="footer__link" target="_blank" rel="noopener">${translated[37]}</a>
        </div>
      </div>
      <div class="footer__bottom">`);
  html = html.replace(/        <p class="footer__copy">[\s\S]*?<\/p>/, `        <p class="footer__copy">${escapeHtml(localeContent.copyright)}</p>`);
  html = html.replace(/        <div class="footer__lang-links">[\s\S]*?        <\/div>/, `        <div class="footer__lang-links" aria-label="${escapeHtml(LANGUAGE_LABELS[locale.tag])}">
${footerLocaleLinks(locale)}
        </div>`);
  html = html.replace('  <!-- CTA -->', `${faqMarkup(locale, localeContent)}  <!-- CTA -->`);

  const runtime = locale.tag === 'en' || locale.tag === 'es'
    ? { demos: sourceInteractive.demos[locale.tag], tones: Object.fromEntries(Object.entries(sourceInteractive.tones[locale.tag]).map(([key, value]) => [key, [value.text, value.meta]])) }
    : interactive[locale.tag];
  if (!runtime) throw new Error(`Interactive content missing for ${locale.tag}`);
  const runtimeJson = JSON.stringify(runtime).replaceAll('<', '\\u003c');
  html = html.replace('  <script src="script.js"></script>', `  <script>window.CURIO_PAGE = ${runtimeJson};</script>\n  <script src="../localized.js"></script>`);

  const routeDir = path.join(root, locale.route);
  fs.mkdirSync(routeDir, { recursive: true });
  fs.writeFileSync(path.join(routeDir, 'index.html'), html);
}

function buildSitemap() {
  const alternates = PUBLISHED_LOCALES.map((locale) => `<xhtml:link rel="alternate" hreflang="${locale.tag}" href="${localeUrl(locale)}"/>`).join('');
  const urls = [
    `<url><loc>${SITE_ORIGIN}${SITE_BASE_PATH}/</loc><xhtml:link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}${SITE_BASE_PATH}/"/>${alternates}</url>`,
    ...PUBLISHED_LOCALES.map((locale) => `<url><loc>${localeUrl(locale)}</loc>${alternates}<xhtml:link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}${SITE_BASE_PATH}/"/></url>`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n  ${urls.join('\n  ')}\n</urlset>\n`;
  fs.writeFileSync(path.join(root, 'sitemap.xml'), xml);
  fs.writeFileSync(path.join(root, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE_ORIGIN}${SITE_BASE_PATH}/sitemap.xml\n`);
}

assertBaseline();
const template = fs.readFileSync(templatePath, 'utf8');
const sourceScript = fs.readFileSync(sourceScriptPath, 'utf8');
const sourceInteractive = extractOriginalInteractive(sourceScript);
const cu5Manifest = JSON.parse(fs.readFileSync(cu5ManifestPath, 'utf8'));
copyApprovedAssets(cu5Manifest);
for (const locale of PUBLISHED_LOCALES) buildLocale(locale, template, sourceInteractive);
buildSitemap();
console.log(`Built ${PUBLISHED_LOCALES.length} locale routes from the protected Curio landing.`);
