import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { PUBLISHED_LOCALES, SITE_BASE_PATH, SITE_ORIGIN, content } from '../src/locales.mjs';
import { interactive } from '../src/interactive.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appRoot = path.resolve(root, process.env.CURIO_APP_ROOT || '../../vibe/curio_app');
const errors = [];

const EXPECTED_LOCALES = [
  { tag: 'en', route: 'en', label: 'English', ogLocale: 'en_US', assetLocale: 'en' },
  { tag: 'es', route: 'es', label: 'Español', ogLocale: 'es_419', assetLocale: 'es' },
  { tag: 'fr', route: 'fr', label: 'Français', ogLocale: 'fr_FR', assetLocale: 'fr' },
  { tag: 'pt-BR', route: 'pt-br', label: 'Português (Brasil)', ogLocale: 'pt_BR', assetLocale: 'pt-BR' },
  { tag: 'id', route: 'id', label: 'Bahasa Indonesia', ogLocale: 'id_ID', assetLocale: 'id' },
  { tag: 'tr', route: 'tr', label: 'Türkçe', ogLocale: 'tr_TR', assetLocale: 'tr' },
  { tag: 'de', route: 'de', label: 'Deutsch', ogLocale: 'de_DE', assetLocale: 'de' },
  { tag: 'it', route: 'it', label: 'Italiano', ogLocale: 'it_IT', assetLocale: 'it' },
  { tag: 'pl', route: 'pl', label: 'Polski', ogLocale: 'pl_PL', assetLocale: 'pl' },
  { tag: 'ja', route: 'ja', label: '日本語', ogLocale: 'ja_JP', assetLocale: 'ja' },
  { tag: 'ko', route: 'ko', label: '한국어', ogLocale: 'ko_KR', assetLocale: 'ko' },
];

function check(condition, message) {
  if (!condition) errors.push(message);
}

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function count(value, pattern) {
  return [...value.matchAll(pattern)].length;
}

function normalizeText(value) {
  return value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function localeLower(value, locale) {
  return value.toLocaleLowerCase(locale);
}

function schemaHasType(node, expected) {
  const types = Array.isArray(node?.['@type']) ? node['@type'] : [node?.['@type']];
  return types.includes(expected);
}

function pngSize(filePath) {
  const bytes = fs.readFileSync(filePath);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

const assetAuditPath = path.join(root, 'docs/cu5-assets.json');
check(fs.existsSync(assetAuditPath), 'Missing CU5 asset audit.');
const assetAudit = fs.existsSync(assetAuditPath) ? JSON.parse(fs.readFileSync(assetAuditPath, 'utf8')) : { assets: [], protectedBaseline: {} };
const sourceManifestPath = assetAudit.sourceManifest ? path.join(appRoot, assetAudit.sourceManifest) : '';
check(Boolean(assetAudit.sourceManifest), 'CU5 asset audit is missing its source manifest path.');
check(Boolean(sourceManifestPath) && fs.existsSync(sourceManifestPath), 'CU5 source manifest is missing.');
if (sourceManifestPath && fs.existsSync(sourceManifestPath)) {
  check(sha256(sourceManifestPath) === assetAudit.sourceManifestSha256, 'CU5 source manifest hash differs from the asset audit.');
}

for (const [relative, expected] of Object.entries(assetAudit.protectedBaseline || {})) {
  const filePath = path.join(root, relative);
  check(fs.existsSync(filePath), `Protected baseline file missing: ${relative}`);
  if (fs.existsSync(filePath)) check(sha256(filePath) === expected, `Protected EN/ES baseline drift: ${relative}`);
}

const routeSet = new Set(PUBLISHED_LOCALES.map((locale) => locale.route));
check(JSON.stringify(PUBLISHED_LOCALES) === JSON.stringify(EXPECTED_LOCALES), 'PUBLISHED_LOCALES differs from the approved 11-locale contract.');
check(routeSet.size === PUBLISHED_LOCALES.length, 'Locale routes must be unique.');
check(new Set(PUBLISHED_LOCALES.map((locale) => locale.tag)).size === PUBLISHED_LOCALES.length, 'Locale tags must be unique.');
check(Object.keys(content).length === PUBLISHED_LOCALES.length, 'Content and publication locale counts differ.');

const rootHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
check(rootHtml.includes("params.get('lang')"), 'Root page must preserve the legacy ?lang= locale links.');
check(rootHtml.includes("window.location.replace(target.href)"), 'Legacy ?lang= links must redirect before rendering the old selector.');
for (const locale of PUBLISHED_LOCALES) {
  check(rootHtml.includes(`'${locale.route}'`), `Legacy language router is missing route: ${locale.route}`);
}

for (const locale of PUBLISHED_LOCALES.filter((item) => item.tag !== 'en' && item.tag !== 'es')) {
  const demos = interactive[locale.tag]?.demos || [];
  check(demos.length >= 2, `${locale.tag}: interactive demo needs at least two topics.`);
  for (const demo of demos) {
    check(demo.facts?.length === 3, `${locale.tag}: every demo topic must contain exactly three facts.`);
    check(new Set(demo.facts || []).size === 3, `${locale.tag}: demo facts must be distinct.`);
  }
}

const targetTerms = {
  en: 'interesting facts', es: 'datos interesantes', fr: 'faits insolites', 'pt-BR': 'fatos curiosos',
  id: 'pengetahuan umum', tr: 'ilginç bilgi',
  de: 'interessante Fakten', it: 'fatti interessanti', pl: 'ciekawostki', ja: '豆知識', ko: '재미있는 사실',
};

for (const locale of PUBLISHED_LOCALES) {
  const relative = `${locale.route}/index.html`;
  const filePath = path.join(root, relative);
  check(fs.existsSync(filePath), `Missing route: ${relative}`);
  if (!fs.existsSync(filePath)) continue;
  const html = fs.readFileSync(filePath, 'utf8');
  const canonical = `${SITE_ORIGIN}${SITE_BASE_PATH}/${locale.route}/`;
  const expectedOgImage = locale.tag === 'en' || locale.tag === 'es'
    ? `${SITE_ORIGIN}${SITE_BASE_PATH}/assets/og-image.png`
    : `${SITE_ORIGIN}${SITE_BASE_PATH}/assets/og/${locale.assetLocale}.png`;
  const expectedScreenshot = `${SITE_ORIGIN}${SITE_BASE_PATH}/assets/screenshots/${locale.assetLocale}/hero.png`;
  check(html.includes(`<html lang="${locale.tag}">`), `${relative}: incorrect html lang.`);
  check(html.includes('<meta name="viewport" content="width=device-width, initial-scale=1.0">'), `${relative}: viewport meta is missing.`);
  check(html.includes('<meta name="theme-color" content="#F6F2EC">'), `${relative}: theme-color is missing.`);
  check(count(html, /<title>/g) === 1, `${relative}: expected exactly one title.`);
  check(count(html, /<link rel="canonical"/g) === 1, `${relative}: expected exactly one canonical.`);
  check(html.includes(`<link rel="canonical" href="${canonical}">`), `${relative}: incorrect canonical.`);
  check(count(html, /<link rel="alternate" hreflang=/g) === PUBLISHED_LOCALES.length + 1, `${relative}: incomplete hreflang set.`);
  for (const alternate of PUBLISHED_LOCALES) {
    check(html.includes(`hreflang="${alternate.tag}" href="${SITE_ORIGIN}${SITE_BASE_PATH}/${alternate.route}/"`), `${relative}: missing hreflang ${alternate.tag}.`);
    check(html.includes(`data-url="../${alternate.route}/"`), `${relative}: language picker missing ${alternate.tag}.`);
  }
  check(html.includes(`hreflang="x-default" href="${SITE_ORIGIN}${SITE_BASE_PATH}/"`), `${relative}: missing x-default.`);
  check(!html.includes('class="lang-en"') && !html.includes('class="lang-es"'), `${relative}: legacy language toggles leaked into generated route.`);
  check(!html.includes('navigator.language') && !html.includes('localStorage'), `${relative}: browser-language behavior must not be embedded.`);
  check(html.includes('<a class="skip-link" href="#main-content">'), `${relative}: skip link is missing.`);
  check(html.includes('<main id="main-content">') && html.includes('</main>'), `${relative}: main landmark is missing.`);
  check(count(html, /href="https:\/\/apps\.apple\.com\/app\/id6760915812"/g) === 2, `${relative}: Apple store buttons changed.`);
  check(count(html, /href="https:\/\/play\.google\.com\/store\/apps\/details\?id=dev\.armandojimenez\.curio"/g) === 2, `${relative}: Google Play buttons changed.`);
  check(count(html, /assets\/app-store-badge\.svg/g) === 2, `${relative}: App Store badge asset changed.`);
  check(count(html, /assets\/google-play-badge\.svg/g) === 2, `${relative}: Google Play badge asset changed.`);
  check(count(html, /<a href="https:\/\/apps\.apple\.com\/app\/id6760915812" class="store-badge" target="_blank" rel="noopener">/g) === 2, `${relative}: Apple store anchor markup changed.`);
  check(count(html, /<a href="https:\/\/play\.google\.com\/store\/apps\/details\?id=dev\.armandojimenez\.curio" class="store-badge" target="_blank" rel="noopener">/g) === 2, `${relative}: Google Play anchor markup changed.`);
  check(count(html, /<details class="faq__item">/g) === 3, `${relative}: expected three visible FAQ items.`);
  check(html.includes('id="demo-facts" role="status" aria-live="polite" aria-atomic="false"'), `${relative}: demo live region is missing.`);
  check(html.includes('id="demo-btn" aria-controls="demo-facts"'), `${relative}: demo button relationship is missing.`);
  check(count(html, /class="tones__tab(?: active)?" data-tone="[^"]+" aria-pressed="(?:true|false)"/g) === 5, `${relative}: tone button state is incomplete.`);
  check(html.includes('type="application/ld+json"'), `${relative}: missing structured data.`);
  const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  try {
    const schema = JSON.parse(jsonLd || '');
    const appSchema = schema['@graph']?.find((node) => schemaHasType(node, 'MobileApplication'));
    const faqSchema = schema['@graph']?.find((node) => schemaHasType(node, 'FAQPage'));
    check(Boolean(appSchema), `${relative}: missing MobileApplication schema.`);
    check(Boolean(faqSchema), `${relative}: missing FAQPage schema.`);
    if (appSchema) {
      check(appSchema['@id'] === `${canonical}#app`, `${relative}: app schema @id is incorrect.`);
      check(appSchema.url === canonical, `${relative}: app schema URL is incorrect.`);
      check(appSchema.inLanguage === locale.tag, `${relative}: app schema language is incorrect.`);
      check(appSchema.applicationCategory === 'EducationalApplication', `${relative}: app schema category is incorrect.`);
      check(Array.isArray(appSchema.operatingSystem) && appSchema.operatingSystem.includes('iOS') && appSchema.operatingSystem.includes('Android'), `${relative}: app schema operating systems are incomplete.`);
      check(appSchema.image === expectedOgImage, `${relative}: app schema image is incorrect.`);
      check(appSchema.screenshot === expectedScreenshot, `${relative}: app schema screenshot is incorrect.`);
      check(JSON.stringify(appSchema.downloadUrl) === JSON.stringify([content[locale.tag].store.appleUrl, content[locale.tag].store.googleUrl]), `${relative}: app schema download URLs are incorrect.`);
      check(appSchema.offers?.['@type'] === 'Offer' && appSchema.offers?.price === '0' && appSchema.offers?.priceCurrency === 'USD', `${relative}: app schema free offer is incomplete.`);
      check(!('aggregateRating' in appSchema) && !('review' in appSchema), `${relative}: app schema must not contain unverified ratings or reviews.`);
    }
    if (faqSchema) {
      check(faqSchema['@id'] === `${canonical}#faq`, `${relative}: FAQ schema @id is incorrect.`);
      check(faqSchema.inLanguage === locale.tag, `${relative}: FAQ schema language is incorrect.`);
      check(faqSchema.mainEntity?.length === content[locale.tag].faq.length, `${relative}: FAQ schema and visible FAQ count differ.`);
    }
  } catch {
    errors.push(`${relative}: invalid JSON-LD.`);
  }
  const title = html.match(/<title>(.*?)<\/title>/)?.[1] || '';
  const description = html.match(/<meta name="description" content="(.*?)">/)?.[1] || '';
  const descriptionMinimum = locale.tag === 'ja' || locale.tag === 'ko' ? 45 : 120;
  const descriptionMaximum = locale.tag === 'ja' || locale.tag === 'ko' ? 100 : 160;
  check(title.length > 10 && title.length <= 60, `${relative}: title length is ${title.length}.`);
  check(description.length >= descriptionMinimum && description.length <= descriptionMaximum, `${relative}: description length is ${description.length}.`);
  check(!html.includes('Type anything.<br>Learn something') || locale.tag === 'en', `${relative}: English hero copy leaked.`);
  const targetTerm = targetTerms[locale.tag];
  const h1 = normalizeText(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] || '');
  const heroImageTag = html.match(/<div class="hero__screenshot">\s*(<img\b[^>]*>)/)?.[1] || '';
  const heroImageAlt = heroImageTag.match(/\balt="([^"]*)"/)?.[1] || '';
  check(localeLower(title, locale.tag).includes(localeLower(targetTerm, locale.tag)), `${relative}: approved ASO lead term missing from title.`);
  check(localeLower(description, locale.tag).includes(localeLower(targetTerm, locale.tag)), `${relative}: approved ASO lead term missing from description.`);
  if (locale.tag === 'en') check(h1 === "Type anything. Learn something you didn't know.", `${relative}: protected English h1 copy changed.`);
  if (locale.tag === 'es') check(h1 === 'Escribe lo que sea. Aprende algo que no sabías.', `${relative}: protected Spanish h1 copy changed.`);
  if (locale.tag !== 'en' && locale.tag !== 'es') {
    check(localeLower(h1, locale.tag).includes(localeLower(targetTerm, locale.tag)), `${relative}: approved ASO lead term missing from h1.`);
  }
  check(localeLower(heroImageAlt, locale.tag).includes(localeLower(targetTerm, locale.tag)), `${relative}: approved ASO lead term missing from hero alt.`);
  const headings = [...html.matchAll(/<h([1-6])\b/g)].map((match) => Number(match[1]));
  check(headings.filter((level) => level === 1).length === 1, `${relative}: expected exactly one h1.`);
  for (let index = 1; index < headings.length; index += 1) {
    check(headings[index] <= headings[index - 1] + 1, `${relative}: heading level skips from h${headings[index - 1]} to h${headings[index]}.`);
  }
  if (locale.tag !== 'en' && locale.tag !== 'es') {
    check(html.includes('privacy-policy.html?lang=en'), `${relative}: privacy link must use English fallback.`);
    check(html.includes('terms.html?lang=en'), `${relative}: terms link must use English fallback.`);
  }
  if (locale.tag === 'es') {
    check(html.includes('privacy-policy.html?lang=es') && html.includes('terms.html?lang=es'), `${relative}: Spanish legal routing changed.`);
  }
  if (locale.tag === 'ja') check(html.includes('Noto+Sans+JP'), `${relative}: Japanese font import missing.`);
  if (locale.tag === 'ko') check(html.includes('Noto+Sans+KR'), `${relative}: Korean font import missing.`);
  check(html.includes('<link rel="preconnect" href="https://fonts.googleapis.com">'), `${relative}: Google Fonts preconnect is missing.`);
  check(html.includes('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'), `${relative}: Google Fonts static preconnect is missing.`);
  check(html.includes(`<meta property="og:title" content="${content[locale.tag].metaTitle}">`), `${relative}: Open Graph title differs from page title.`);
  check(html.includes(`<meta property="og:url" content="${canonical}">`), `${relative}: Open Graph URL is incorrect.`);
  check(html.includes(`<meta property="og:image" content="${expectedOgImage}">`), `${relative}: Open Graph image is incorrect.`);
  check(html.includes(`<meta property="og:image:alt" content="${content[locale.tag].ogImageAlt}">`), `${relative}: Open Graph image alt is incorrect.`);
  check(html.includes('<meta property="og:type" content="website">'), `${relative}: Open Graph type is missing.`);
  check(html.includes('<meta name="twitter:card" content="summary_large_image">'), `${relative}: Twitter large-image card is missing.`);
  check(html.includes(`<meta name="twitter:image" content="${expectedOgImage}">`), `${relative}: Twitter image is incorrect.`);
  check(html.includes(`<meta name="twitter:image:alt" content="${content[locale.tag].ogImageAlt}">`), `${relative}: Twitter image alt is incorrect.`);

  const images = [...html.matchAll(/<img\b[^>]*>/g)].map((match) => match[0]);
  for (const image of images) {
    check(/\balt="[^"]+"/.test(image), `${relative}: image has missing or empty alt text.`);
    check(/\bwidth="\d+"/.test(image) && /\bheight="\d+"/.test(image), `${relative}: image is missing intrinsic dimensions.`);
  }
  check(/\bloading="eager"/.test(heroImageTag), `${relative}: hero screenshot must load eagerly.`);
  check(/\bfetchpriority="high"/.test(heroImageTag), `${relative}: hero screenshot must have high fetch priority.`);
  check(/\bdecoding="async"/.test(heroImageTag), `${relative}: hero screenshot must decode asynchronously.`);

  const imageMatch = html.match(/<div class="hero__screenshot">\s*<img src="\.\.\/(assets\/screenshots\/[^"]+)"/);
  check(Boolean(imageMatch), `${relative}: localized hero screenshot missing.`);
  if (imageMatch) {
    const imagePath = path.join(root, imageMatch[1]);
    check(fs.existsSync(imagePath), `${relative}: hero screenshot path does not exist.`);
    if (fs.existsSync(imagePath)) check(JSON.stringify(pngSize(imagePath)) === JSON.stringify({ width: 1358, height: 2906 }), `${relative}: hero screenshot dimensions changed.`);
    const audit = assetAudit.assets.find((item) => item.locale === locale.tag && item.kind === 'hero');
    check(Boolean(audit), `${relative}: hero screenshot is not bound to CU5 audit.`);
    if (audit && fs.existsSync(imagePath)) check(sha256(imagePath) === audit.sha256, `${relative}: hero screenshot hash differs from CU5 audit.`);
  }

  const ogRelative = locale.tag === 'en' || locale.tag === 'es' ? 'assets/og-image.png' : `assets/og/${locale.assetLocale}.png`;
  const ogPath = path.join(root, ogRelative);
  const expectedOgSize = locale.tag === 'en' || locale.tag === 'es' ? { width: 1200, height: 630 } : { width: 1024, height: 500 };
  check(fs.existsSync(ogPath), `${relative}: Open Graph image path does not exist.`);
  if (fs.existsSync(ogPath)) check(JSON.stringify(pngSize(ogPath)) === JSON.stringify(expectedOgSize), `${relative}: Open Graph image dimensions changed.`);
  if (locale.tag !== 'en' && locale.tag !== 'es') {
    const ogAudit = assetAudit.assets.find((item) => item.locale === locale.tag && item.kind === 'og');
    check(Boolean(ogAudit), `${relative}: Open Graph image is not bound to CU5 audit.`);
    if (ogAudit && fs.existsSync(ogPath)) check(sha256(ogPath) === ogAudit.sha256, `${relative}: Open Graph image hash differs from CU5 audit.`);
  }

  for (const match of html.matchAll(/(?:src|href)="\.\.\/([^"#?]+)"/g)) {
    check(fs.existsSync(path.join(root, match[1])), `${relative}: missing local dependency ${match[1]}.`);
  }
}

const localizedScript = fs.readFileSync(path.join(root, 'localized.js'), 'utf8');
check(!localizedScript.includes('navigator.language'), 'localized.js must not inspect browser language.');
check(!localizedScript.includes('localStorage'), 'localized.js must not persist or infer browser language.');
check(fs.readFileSync(path.join(root, 'style.css'), 'utf8').includes('@media (prefers-reduced-motion: reduce)'), 'style.css must respect reduced motion.');
check(fs.readFileSync(path.join(root, 'localized.css'), 'utf8').includes('@media (prefers-reduced-motion: reduce)'), 'localized.css must respect reduced motion.');

const sitemapPath = path.join(root, 'sitemap.xml');
check(fs.existsSync(sitemapPath), 'Missing sitemap.xml.');
if (fs.existsSync(sitemapPath)) {
  const sitemap = fs.readFileSync(sitemapPath, 'utf8');
  check(count(sitemap, /<url>/g) === PUBLISHED_LOCALES.length + 1, 'Sitemap URL count is incorrect.');
  const sitemapUrls = [`${SITE_ORIGIN}${SITE_BASE_PATH}/`, ...PUBLISHED_LOCALES.map((locale) => `${SITE_ORIGIN}${SITE_BASE_PATH}/${locale.route}/`)];
  const urlBlocks = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((match) => match[1]);
  for (const url of sitemapUrls) check(urlBlocks.filter((block) => block.includes(`<loc>${url}</loc>`)).length === 1, `Sitemap URL is missing or duplicated: ${url}`);
  for (const block of urlBlocks) {
    for (const locale of PUBLISHED_LOCALES) {
      check(block.includes(`<xhtml:link rel="alternate" hreflang="${locale.tag}" href="${SITE_ORIGIN}${SITE_BASE_PATH}/${locale.route}/"/>`), `Sitemap entry has incomplete hreflang: ${locale.tag}`);
    }
    check(block.includes(`<xhtml:link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}${SITE_BASE_PATH}/"/>`), 'Sitemap entry is missing x-default.');
  }
}
const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
check(robots === `User-agent: *\nAllow: /\nSitemap: ${SITE_ORIGIN}${SITE_BASE_PATH}/sitemap.xml\n`, 'robots.txt differs from the expected crawl policy.');

if (errors.length) {
  console.error(`CU6 validation failed with ${errors.length} issue(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`CU6 validation passed: ${PUBLISHED_LOCALES.length} routes, protected EN/ES baseline, CU5-bound images, SEO, legal fallback, and no auto-redirect.`);
