'use strict';
// Gradi višestraničnu statičku stranicu u mapu dist/ iz JSON datoteka u content/.
// Pokretanje: node build.js (bez dodatnih paketa).

const fs = require('fs');
const path = require('path');

const root = __dirname;
const dist = path.join(root, 'dist');
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(root, 'content', f), 'utf8'));

// Svaka objava i svaki pohod su zasebna datoteka u svojoj mapi (tako ih uređuje CMS na /admin/).
// Naziv datoteke objave (bez .json) je ujedno njezina adresa: /objave/<naziv>/
const readDir = (dir) => {
  const d = path.join(root, 'content', dir);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter((f) => f.endsWith('.json')).sort()
    .map((f) => ({ slug: f.slice(0, -5), ...JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')) }));
};

const site = readJson('site.json');
const hikesAll = readDir('pohodi').map(({ slug, ...h }) => h).sort((a, b) => a.date.localeCompare(b.date));
// Putanje slika i priloga iz CMS-a: dodaj početnu kosu crtu ako nedostaje i upozori na datoteke koje ne postoje
const fixPath = (x) => (typeof x === 'string' && x && !/^(https?:)?\/\//.test(x) && !x.startsWith('/') ? '/' + x : x);
const checkFile = (x, where) => { if (typeof x === 'string' && x.startsWith('/') && !fs.existsSync(path.join(__dirname, decodeURI(x)))) console.warn(`Upozorenje: ne postoji ${x} (${where})`); };
const fixMedia = (p) => {
  p.image = fixPath(p.image); checkFile(p.image, p.slug);
  if (Array.isArray(p.gallery)) p.gallery = p.gallery.map(fixPath).filter(Boolean), p.gallery.forEach((g) => checkFile(g, p.slug));
  if (Array.isArray(p.attachments)) p.attachments.forEach((a) => { a.file = fixPath(a.file); checkFile(a.file, p.slug); });
  return p;
};
const posts = readDir('objave').map(fixMedia).sort((a, b) => b.date.localeCompare(a.date) || String(b.time || '').localeCompare(String(a.time || '')) || b.slug.localeCompare(a.slug));
const odsjeci = readJson('odsjeci.json');
const skloniste = readJson('skloniste.json');
const clanstvo = readJson('clanstvo.json');
const putovi = readJson('putovi.json');
const readOpt = (f, def) => (fs.existsSync(path.join(root, 'content', f)) ? readJson(f) : def);
const dokumenti = readOpt('dokumenti.json', { title: 'Dokumenti društva', groups: [] });
const galerija = readOpt('fotogalerija.json', { title: 'Fotogalerija', images: [] });
const edukacije = readOpt('edukacije.json', { title: 'Edukacije', intro: [], items: [] });
const stareAdrese = readOpt('stare-adrese.json', {});

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dd = (n) => String(n).padStart(2, '0');

const MONTHS = ['sij', 'velj', 'ožu', 'tra', 'svi', 'lip', 'srp', 'kol', 'ruj', 'lis', 'stu', 'pro'];
const MONTHS_NOM = ['siječanj', 'veljača', 'ožujak', 'travanj', 'svibanj', 'lipanj', 'srpanj', 'kolovoz', 'rujan', 'listopad', 'studeni', 'prosinac'];
const DAYS = ['nedjelja', 'ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota'];
const CATEGORY = { vodicki: 'Vodički', visoko: 'Visokogorski', marka: 'Markacisti' };
const LEVEL = { lagano: ['l1', 'Lagano'], srednje: ['l2', 'Srednje'], zahtjevno: ['l3', 'Zahtjevno'] };
const POST_TYPE = { izvjestaj: 'Izvještaj', raspis: 'Raspis', novost: 'Novost' };
// Popisi objava: po vrsti i po odsjeku (adresa /objave/<kljuc>/)
const LISTS = [
  { key: 'raspisi', label: 'Raspisi', title: 'Raspisi pohoda', test: (p) => p.type === 'raspis' },
  { key: 'izvjestaji', label: 'Izvještaji', title: 'Izvještaji', test: (p) => p.type === 'izvjestaj' },
  { key: 'novosti', label: 'Novosti', title: 'Novosti', test: (p) => p.type === 'novost' },
  { key: 'vodicki-odsjek', label: 'Vodički', title: 'Objave Vodičkog odsjeka', test: (p) => p.section === 'vodicki', section: 'vodicki' },
  { key: 'visokogorski-odsjek', label: 'Visokogorski', title: 'Objave Visokogorskog odsjeka', test: (p) => p.section === 'visoko', section: 'visoko' },
  { key: 'markacisti', label: 'Markacisti', title: 'Markacističke akcije', test: (p) => p.section === 'marka', section: 'marka' }
];
const SECTION_LIST = Object.fromEntries(LISTS.filter((l) => l.section).map((l) => [l.section, l]));
const PER_PAGE = 24;

const parse = (iso) => { const [y, m, d] = iso.split('-').map(Number); return { y, m, d, dow: new Date(Date.UTC(y, m - 1, d)).getUTCDay() }; };
const fmt = (iso) => { const p = parse(iso); return `${dd(p.d)}.${dd(p.m)}.${p.y}.`; };

// Datum izgradnje, po vremenu Europe/Zagreb
const todayIso = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zagreb' }).format(new Date());
const hikes = hikesAll.filter((h) => (h.dateEnd || h.date) >= todayIso);

// ---------- ilustracije ----------
const ART = {
  1: '<path class="m1" d="M0 110 L70 50 L130 90 L210 30 L290 95 L350 60 L400 90 L400 150 L0 150Z"/><path class="m2" d="M0 128 L90 84 L170 118 L260 72 L340 120 L400 100 L400 150 L0 150Z"/><path class="m3" d="M0 142 L120 118 L240 138 L360 114 L400 126 L400 150 L0 150Z"/>',
  2: '<path class="m1" d="M0 100 L60 70 L120 96 L200 40 L260 80 L330 48 L400 84 L400 150 L0 150Z"/><path class="m2" d="M0 120 L100 90 L180 112 L280 80 L400 116 L400 150 L0 150Z"/><path class="m3" d="M0 140 L110 126 L220 140 L320 122 L400 138 L400 150 L0 150Z"/>',
  3: '<path class="m1" d="M0 90 L80 40 L150 80 L220 20 L300 76 L400 36 L400 150 L0 150Z"/><path class="m2" d="M0 118 L70 88 L160 120 L250 70 L340 112 L400 92 L400 150 L0 150Z"/><path class="m3" d="M0 142 L100 124 L200 140 L310 118 L400 134 L400 150 L0 150Z"/>'
};
const art = (n) => `<svg class="art" viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect class="sky" width="400" height="150"/>${ART[n] || ART[1]}</svg>`;
// Logo društva: markacija s planinom i stazom prema vrhu (isti crtež je images/logo.svg i favicon.svg)
const LOGO_INNER = '<defs><clipPath id="pzk-in"><circle cx="32" cy="32" r="21"/></clipPath></defs> <circle cx="32" cy="32" r="28" fill="#c4372c"/> <circle cx="32" cy="32" r="21" fill="#ffffff"/> <g clip-path="url(#pzk-in)"> <path d="M4 44 L17 30 L24 36 L30 31 L60 56 L4 56 Z" fill="#7fa893"/> <path d="M8 58 L22 40 L27 44 L37 22 L60 58 Z" fill="#1f4a38"/> <path d="M37 22 L41.6 32 L39 30.4 L37 33 L34.8 30.2 L32.6 31.6 Z" fill="#ffffff"/> <path d="M31 55 L37 50 L33 45.5 L38 41 L35.5 37" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2.4 2.2"/> </g>';
const LOGO = `<svg class="logo" width="52" height="52" viewBox="0 0 64 64" aria-hidden="true">${LOGO_INNER}</svg>`;
const RIDGE = '<svg class="ridge" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true"><path class="far" d="M0 70 L120 40 L210 62 L330 18 L450 58 L560 32 L690 66 L800 24 L930 60 L1050 36 L1200 64 L1200 120 L0 120Z"/><path class="near" d="M0 96 L90 80 L180 92 L300 66 L420 90 L540 72 L660 94 L790 70 L910 92 L1030 76 L1130 90 L1200 82 L1200 120 L0 120Z"/></svg>';
// Ikone (crtež linijom, boja iz CSS-a)
const ICON_PATHS = {
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>',
  ascent: '<path d="M3 20l6-9 4 5 3-4 5 8z"/><path d="M16 3v6M13.5 5.5L16 3l2.5 2.5"/>',
  hourglass: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
  van: '<path d="M3 16V8a2 2 0 0 1 2-2h9l4 4h1a2 2 0 0 1 2 2v4h-2"/><path d="M3 16h2m4 0h6"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14c3 0 5 2 5 5"/>',
  peaks: '<path d="M2 20l7-12 4 6 3-4 6 10z"/><path d="M7.5 10.5l1.5 1.5 1.5-1.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 15l2 2 4-4"/>',
  notice: '<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8 11h8M8 15h8M8 19h5"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  axe: '<path d="M14 4l-10 16"/><path d="M9 3c3 0 6 1 8 3l-3 1c-1-1-3-2-5-2z"/><path d="M14 4l3 4"/>',
  blaze: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  hut: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-1.5 1.7-2.5 3-2.5s2.5 1 3 2.5M14 10h4M14 13h3"/>',
  sign: '<path d="M12 3v18M12 5h7l2 2.5-2 2.5h-7M12 12H5l-2 2.5L5 17h7"/>'
};
const icon = (name, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ICON_PATHS.sign}</svg>`;
// Ikona pločice prema adresi na koju vodi (pločice se mijenjaju u CMS-u, nepoznata adresa dobiva putokaz)
const TILE_ICON = { '/kalendar-pohoda/': 'calendar', '/objave/': 'notice', '/vodicki-odsjek/': 'compass', '/visokogorski-odsjek/': 'axe', '/markacisti/': 'blaze', '/planinarski-putovi/': 'map', '/skloniste-kremenjak/': 'hut', '/clanstvo/': 'card' };
const FACT_ICON = { Polazak: 'clock', Zahtjevnost: 'peaks', Duljina: 'route', Uspon: 'ascent', 'Vrijeme hoda': 'hourglass', Prijevoz: 'van', Vodiči: 'people' };
// Zahtjevnost kao 1 do 3 vrha
const peaksHtml = (n) => `<span class="peaks" aria-hidden="true">${[1, 2, 3].map((i) => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
// Panorama iznad podnožja
const PANORAMA = '<svg class="panorama" viewBox="0 0 1200 140" preserveAspectRatio="none" aria-hidden="true"><path class="p1" d="M0 92 L70 70 L130 82 L210 40 L270 66 L340 30 L400 58 L470 50 L540 18 L600 52 L660 44 L740 70 L800 34 L870 58 L940 26 L1010 60 L1080 48 L1140 72 L1200 60 L1200 140 L0 140Z"/><path class="p2" d="M0 112 L90 92 L170 104 L250 78 L330 100 L420 84 L500 102 L590 76 L680 98 L760 86 L850 106 L930 82 L1020 100 L1110 88 L1200 104 L1200 140 L0 140Z"/><path class="p3" d="M0 128 L120 116 L240 126 L380 112 L520 126 L660 114 L800 128 L940 116 L1080 126 L1200 118 L1200 140 L0 140Z"/></svg>';

const SHELTER_ART = '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect class="sky" width="400" height="300"/><path class="m1" d="M0 190 L90 100 L170 170 L260 70 L340 150 L400 120 L400 300 L0 300Z"/><path class="m2" d="M0 230 L120 170 L220 220 L330 160 L400 200 L400 300 L0 300Z"/><path class="m3" d="M0 270 L140 240 L280 268 L400 244 L400 300 L0 300Z"/><path d="M182 242 L214 218 L246 242 L246 262 L182 262Z" fill="var(--surface)"/><path d="M176 244 L214 214 L252 244" fill="none" stroke="var(--red)" stroke-width="5" stroke-linejoin="round"/></svg>';

// ---------- zajednički dijelovi ----------
function navHtml(current) {
  return '<ul class="nav-main">' + site.nav.map((i) => {
    const isCurrent = i.href === current || (i.match || []).includes(current);
    const cls = [i.join ? 'nav-join' : '', i.children ? 'has-sub' : '', isCurrent ? 'current' : ''].filter(Boolean).join(' ');
    const sub = i.children ? '<ul class="sub">' + i.children.map((c) => `<li><a href="${esc(c.href)}">${esc(c.label)}</a></li>`).join('') + '</ul>' : '';
    return `<li${cls ? ` class="${cls}"` : ''}><a href="${esc(i.href)}"${isCurrent ? ' aria-current="page"' : ''}>${i.join ? icon('card', 'ico-join') : ''}<span>${esc(i.label)}</span>${i.children ? '<svg class="caret" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg>' : ''}</a>${sub}</li>`;
  }).join('') + '</ul>';
}

// Naziv u zaglavlju: "Planinarsko društvo" sitno iznad, ime društva krupno
function brandText() {
  const m = String(site.name).match(/^(planinarsko društvo)\s+(.+)$/i);
  const year = (String(site.founded || '').match(/\b(1[89]|20)\d{2}\b/) || [])[0];
  const sub = [site.tagline, year && `od ${year}.`].filter(Boolean).join(' · ');
  return `<span class="brand-txt">${m ? `<small class="kicker">${esc(m[1])}</small><b>${esc(m[2])}</b>` : `<b>${esc(site.name)}</b>`}${sub ? `<small>${esc(sub)}</small>` : ''}</span>`;
}

function header(current) {
  return `<header class="top"><div class="wrap">
<a class="brand" href="/" aria-label="${esc(site.name)}, početna stranica">${LOGO}${brandText()}</a>
<button class="menu-btn" id="menuBtn" aria-expanded="false" aria-controls="mainNav">Izbornik</button>
<nav id="mainNav" aria-label="Glavni izbornik">${navHtml(current)}</nav>
</div></header>`;
}

function footer() {
  const c = site.contact;
  return `<div class="pano-wrap">${PANORAMA}</div><footer>
<div class="wrap foot-slogan"><span class="blaze" aria-hidden="true"></span><p>Vidimo se na stazi.</p></div>
<div class="wrap">
<div><h3>Adresa</h3><p>${esc(site.name)}<br>${c.address.map(esc).join('<br>')}${site.founded ? `<br>${esc(site.founded)}` : ''}</p></div>
<div><h3>Kontakt</h3><ul><li>${esc(c.email)}</li>${c.meetings ? `<li>${esc(c.meetings)}</li>` : ''}${c.facebook ? `<li><a href="${esc(c.facebook)}" rel="noopener">Facebook</a></li>` : ''}</ul></div>
<div><h3>Poveznice</h3><ul><li><a href="/kalendar-pohoda/">Kalendar pohoda</a></li><li><a href="/objave/">Objave</a></li><li><a href="/dokumenti/">Dokumenti društva</a></li><li><a href="/fotogalerija/">Fotogalerija</a></li><li><a href="/clanstvo/">Članstvo</a></li><li><a href="/kolacici/">Politika privatnosti i kolačića</a></li>${GTAG ? '<li><button type="button" class="link-btn" data-consent-open>Postavke kolačića</button></li>' : ''}</ul></div>
${(site.memberships || []).length ? `<div><h3>Savezi</h3><ul>${site.memberships.map((m) => `<li><a href="${esc(m.href)}" rel="noopener">${esc(m.label)}</a></li>`).join('')}</ul></div>` : ''}
</div>
${site.footerNote ? `<div class="note"><div class="wrap">${esc(site.footerNote)}</div></div>` : ''}
</footer>`;
}

// Google Analytics (oznaka iz site.json) učitava se tek nakon privole posjetitelja; vidi js/main.js.
// Ako se "googleTag" isprazni, nestaju i baner, i gumb "Postavke kolačića", i dio politike o Analyticsu.
const GTAG = /^(G|GT|GTM)-[A-Z0-9]+$/.test(site.googleTag || '') ? site.googleTag : '';
const PRIVACY_URL = '/kolacici/';
function cookieBar() {
  if (!GTAG) return '';
  // AZOP: "Odbijam sve" i "Prihvaćam sve" istog izgleda, uz "Postavke kolačića" na prvoj razini; X zatvara bez privole
  const actions = (mid) => `<div class="consent-actions"><button type="button" class="btn btn-choice" data-consent="ne">Odbijam sve</button>${mid}<button type="button" class="btn btn-choice" data-consent="da">Prihvaćam sve</button></div>`;
  return `<div class="consent" id="cookieBar" data-gtag="${esc(GTAG)}" role="dialog" aria-labelledby="consentTitle" hidden>
<button type="button" class="consent-x" data-consent-close aria-label="Zatvori bez prihvaćanja kolačića">&times;</button>
<div class="consent-main">
<h2 id="consentTitle">Kolačići</h2>
<p>Uz vaš pristanak koristili bismo analitičke kolačiće Google Analyticsa (Google) da bismo znali koliko posjetitelja ima stranica i koje se stranice čitaju. Bez pristanka se ne učitavaju. <a href="${PRIVACY_URL}">Politika privatnosti i kolačića</a></p>
${actions('<button type="button" class="btn btn-choice" data-consent-settings aria-expanded="false" aria-controls="consentSettings">Postavke kolačića</button>')}
</div>
<div class="consent-settings" id="consentSettings" hidden>
<h2>Postavke kolačića</h2>
<div class="consent-cat"><input type="checkbox" id="consentNecessary" checked disabled><label for="consentNecessary"><b>Nužni</b> <small>uvijek uključeni</small><span>Pamte samo vaš odabir o kolačićima (u pregledniku, 12 mjeseci). Ne šalju se nikome.</span></label></div>
<div class="consent-cat"><input type="checkbox" id="consentAnalytics"><label for="consentAnalytics"><b>Analitički: Google Analytics</b><span>Pomažu nam saznati koliko ljudi posjećuje stranicu i koje se stranice čitaju. Podatke dobiva Google (Irska i SAD). Kolačići traju do 2 godine. <a href="${PRIVACY_URL}">Više u Politici privatnosti</a></span></label></div>
${actions('<button type="button" class="btn btn-choice" data-consent="odabir">Spremi odabir</button>')}
</div>
</div>`;
}
function cookiesPage() {
  const c = site.contact;
  const oib = ((site.official || []).find((o) => o.k === 'OIB') || {}).v || '';
  const rows = [
    ['pd-privola', 'nužno', 'pamti vaš odabir o kolačićima (pohrana u pregledniku, ne šalje se nikome)', '12 mjeseci', 'samo vaš preglednik'],
    ...(GTAG ? [
      ['_ga', 'analitički', 'nasumični broj kojim Google Analytics razlikuje posjetitelje i vrijeme prvog posjeta; ne sadrži vaše ime ni kontakt podatke', 'do 2 godine', 'Google'],
      [`_ga_${GTAG.replace(/^G-/, '')}`, 'analitički', 'pamti tijek trenutnog posjeta, npr. koliko je stranica pregledano (Google Analytics)', 'do 2 godine', 'Google'],
    ] : []),
  ];
  const table = `<div class="table-wrap"><table class="cookie-table"><thead><tr><th>Naziv</th><th>Vrsta</th><th>Svrha</th><th>Trajanje</th><th>Primatelj</th></tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x, i) => `<td>${i === 0 ? `<code>${esc(x)}</code>` : esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const before = [
    '## Voditelj obrade',
    `${site.name}, ${c.address.join(', ')}${oib ? `, OIB ${oib}` : ''}. Kontakt za pitanja o osobnim podacima: [${c.email}](mailto:${c.email}).`,
    '## Što stranica prikuplja',
    'Stranica nema korisničke račune, obrasce ni oglase i ne prodaje niti dijeli podatke o posjetiteljima.' + (GTAG ? ' Jedina obrada za koju tražimo privolu je mjerenje posjećenosti putem Google Analyticsa.' : ' Ne koristimo alate za praćenje posjetitelja.'),
    ...(GTAG ? [
      '## Google Analytics',
      '- **Svrha:** saznati koliko posjetitelja ima stranica, koje se stranice najviše čitaju te s kojih uređaja i iz kojih zemalja posjetitelji dolaze.',
      '- **Pravna osnova:** vaša privola (članak 6. stavak 1. točka (a) Opće uredbe o zaštiti podataka i članak 43. stavak 4. Zakona o elektroničkim komunikacijama). Bez privole se Google Analytics uopće ne učitava.',
      '- **Podaci:** posjećene stranice, vrijeme posjeta, vrsta uređaja i preglednika, približna lokacija (država i grad) te nasumični identifikator u kolačiću. Google navodi da IP adrese posjetitelja iz EU-a ne zapisuje i ne pohranjuje.',
      '- **Primatelji:** Google Ireland Limited (Irska) kao izvršitelj obrade; podatke može obrađivati i Google LLC (SAD).',
      '- **Prijenos izvan EGP-a:** u SAD, na temelju Okvira za zaštitu privatnosti podataka EU–SAD (odluka Europske komisije o primjerenosti od 10. srpnja 2023.) i standardnih ugovornih klauzula.',
      '- **Rok čuvanja:** podaci u Google Analyticsu čuvaju se 14 mjeseci, a zatim se automatski brišu.',
      '- Društvo ne koristi Google Analytics za oglašavanje: Google signali i personalizacija oglasa su isključeni.',
    ] : []),
    '## Kolačići i pohrana u pregledniku',
  ];
  const after = [
    ...(GTAG ? ['Privolu možete u svakom trenutku dati, promijeniti ili povući jednako lako kao što ste je dali: gumbom ispod ili „Postavke kolačića” u podnožju svake stranice. Kad privolu povučete, kolačići Google Analyticsa se brišu. Povlačenje ne utječe na zakonitost obrade prije povlačenja.'] : []),
    '## Ostale usluge trećih strana',
    '- **Fontovi** se poslužuju s ove stranice, pa se pri otvaranju stranice ništa ne šalje Googleu ili drugima.',
    '- **Karta skloništa** (OpenStreetMap, OpenStreetMap Foundation, Ujedinjena Kraljevina) učitava se tek kad kliknete „Prikaži kartu”; tada OpenStreetMap vidi vašu IP adresu.',
    '- **Poveznice** na Facebook, YouTube, Google karte i druge stranice vode na te stranice, gdje vrijede njihova pravila privatnosti.',
    '- **Uređivanje stranice** (/admin/, samo za urednike društva) koristi prijavu GitHub računom i alat Sveltia CMS; pritom se pristupni podaci urednika spremaju u njegov preglednik.',
    '## Vaša prava',
    `Imate pravo na pristup svojim podacima, ispravak, brisanje, ograničenje obrade, prenosivost i prigovor te pravo povući privolu. Zahtjev pošaljite na [${c.email}](mailto:${c.email}).`,
    'Ako smatrate da obrada nije zakonita, možete podnijeti prigovor nadzornom tijelu: **Agencija za zaštitu osobnih podataka (AZOP)**, Selska cesta 136, 10000 Zagreb, [azop.hr](https://azop.hr).',
    `Zadnja izmjena: ${fmt(PRIVACY_UPDATED)}`,
  ];
  const body = `${pageHead('Politika privatnosti i kolačića', '', '', [])}
<main class="block"><div class="wrap"><article class="article">
${bodyHtml(before)}
${table}
${bodyHtml(after)}
${GTAG ? '<p><button type="button" class="btn btn-line" data-consent-open>Postavke kolačića</button></p>' : ''}
</article></div></main>`;
  return layout({ title: 'Politika privatnosti i kolačića', description: 'Kako Planinarsko društvo Pazinka obrađuje podatke posjetitelja stranice i koristi kolačiće.', body, path: PRIVACY_URL });
}
const PRIVACY_UPDATED = '2026-11-26';

function layout({ title, description, body, path: pagePath, image }) {
  const fullTitle = title ? `${title} | ${site.name}` : site.name;
  // Oznake za lijep prikaz poveznice na Facebooku i drugdje (slika samo s punom adresom)
  const base = (site.url || '').replace(/\/$/, '');
  const img = image ? (/^https?:\/\//.test(image) ? image : (base ? base + image : '')) : '';
  const og = [['og:type', title ? 'article' : 'website'], ['og:site_name', site.name], ['og:title', title || site.name], ['og:description', description || site.description], base && pagePath ? ['og:url', base + pagePath] : null, img ? ['og:image', img] : null]
    .filter(Boolean).map(([k, v]) => `<meta property="${k}" content="${esc(v)}">`).join('\n');
  const canonical = site.url && pagePath ? `<link rel="canonical" href="${esc(site.url.replace(/\/$/, '') + pagePath)}">` : '';
  return `<!doctype html>
<html lang="hr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || site.description)}">
${site.noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
${canonical}
${og}
<link rel="preload" href="/fonts/source-sans-3-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/fonts.css">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/css/style.css">
</head>
<body>
${header(pagePath)}
${body}
${footer()}
${cookieBar()}
<script src="/js/main.js" defer></script>
</body>
</html>
`;
}

function pageHead(title, label, lead, crumbs = []) {
  const trail = [['/', 'Početna'], ...crumbs].map(([h, t]) => `<a href="${esc(h)}">${esc(t)}</a>`).join(' / ');
  return `<section class="page-head"><div class="wrap">
<p class="crumb">${trail} / ${esc(title)}</p>
${label ? `<span class="label">${esc(label)}</span>` : ''}
<h1>${esc(title)}</h1>
${lead ? `<p class="lead">${esc(lead)}</p>` : ''}
</div>${RIDGE.replace('class="ridge"', 'class="ridge small"')}</section>`;
}

// Oblikovanje teksta u objavama i opisima: [tekst](adresa), **podebljano**; blokovi "## podnaslov" i "- stavka"
function md(t) {
  let h = esc(t);
  h = h.replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/|mailto:)[^\s)]+)\)/g, (m, label, url) => {
    const extl = /^https?:/.test(url.replace(/&amp;/g, '&'));
    return `<a href="${url}"${extl ? ' rel="noopener"' : ''}>${label}</a>`;
  });
  return h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}
function bodyHtml(blocks) {
  const out = []; let list = [];
  const flush = () => { if (list.length) { out.push(`<ul>${list.map((x) => `<li>${md(x)}</li>`).join('')}</ul>`); list = []; } };
  for (const b of blocks || []) {
    const t = String(b);
    if (/^- /.test(t)) { list.push(t.slice(2)); continue; }
    flush();
    out.push(/^## /.test(t) ? `<h2>${md(t.slice(3))}</h2>` : `<p>${md(t)}</p>`);
  }
  flush();
  return out.join('\n');
}
const fileExt = (f) => (String(f).split('?')[0].match(/\.([a-z0-9]+)$/i) || [])[1] || '';
function docLink(title, file) {
  const e = fileExt(file).toUpperCase(), sz = fileSize(file);
  return `<a class="doc" href="${esc(file)}"${/^https?:/.test(file) ? ' rel="noopener"' : ' download'}>${icon('notice', 'ico-doc')}<span>${esc(title)}</span><small>${[e, sz].filter(Boolean).join(' · ')}</small></a>`;
}
function galleryHtml(images, title) {
  if (!images || !images.length) return '';
  return `<div class="gallery" data-gallery>${images.map((src, i) => `<a href="${esc(src)}" class="g-item"><img src="${esc(src)}" alt="${esc(title)}, fotografija ${i + 1}" loading="lazy" decoding="async"${ext(src)}></a>`).join('')}</div>`;
}

// Slike s vanjskih adresa šalju se bez referrera, da ih server ne odbije
const ext = (src) => (/^https?:\/\//.test(src) ? ' referrerpolicy="no-referrer"' : '');

const peopleList =(g) => `<div class="group"><h3>${esc(g.title)}</h3><ul class="people">${g.people.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>`;

// ---------- pohodi ----------
function hikeRow(h) {
  const a = parse(h.date);
  let big = dd(a.d) + '.';
  let cls = '';
  if (h.dateEnd && h.dateEnd !== h.date) {
    big = `${dd(a.d)}.–${dd(parse(h.dateEnd).d)}.`;
    cls = ' class="range"';
  }
  const [lc, ln] = LEVEL[h.level] || LEVEL.srednje;
  return `<article class="hike" data-c="${esc(h.category)}" data-end="${esc(h.dateEnd || h.date)}">
<div class="d"><b${cls}>${big}</b><span>${MONTHS[a.m - 1]}</span></div>
<div><h3>${h.post ? `<a href="/objave/${esc(h.post)}/">${esc(h.title)}</a>` : esc(h.title)}</h3><p class="meta"><span class="tag">${esc(CATEGORY[h.category] || h.category)}</span>${esc(h.summary || '')}</p></div>
<span class="lvl ${lc}">${peaksHtml(Number(lc.slice(1)))}${ln}</span>
</article>`;
}

function nextCard(h, hidden) {
  const a = parse(h.date);
  const [, ln] = LEVEL[h.level] || LEVEL.srednje;
  const facts = [['Polazak', h.departure], ['Zahtjevnost', ln], ['Duljina', h.length], ['Uspon', h.ascent], ['Vrijeme hoda', h.duration], ['Prijevoz', h.transport], ['Vodiči', h.guides]].filter((f) => f[1]);
  const dateBig = h.dateEnd && h.dateEnd !== h.date ? `${dd(a.d)}.–${dd(parse(h.dateEnd).d)}.` : `${dd(a.d)}.`;
  // Naslov i gumb vode na raspis (objavu) ako je pohod s njom povezan u CMS-u (polje "Raspis")
  const raspis = h.post && posts.some((q) => q.slug === h.post) ? `/objave/${esc(h.post)}/` : '';
  return `<div class="next" data-end="${esc(h.dateEnd || h.date)}"${hidden ? ' hidden' : ''}>
<span class="label">${icon('sign')}Najbliži pohod</span>
<div class="date"><b>${dateBig}</b><span>${MONTHS_NOM[a.m - 1]} · ${DAYS[a.dow]}</span></div>
<h2>${raspis ? `<a href="${raspis}">${esc(h.title)}</a>` : esc(h.title)}</h2>
${facts.length ? '<dl class="facts">' + facts.map((f) => `<div>${icon(FACT_ICON[f[0]])}<dt>${f[0]}</dt><dd>${esc(f[1])}</dd></div>`).join('') + '</dl>' : `<p>${esc(h.summary || '')}</p>`}
${h.registerUrl ? `<p class="reg"><a class="btn btn-red" href="${esc(h.registerUrl)}" rel="noopener">${esc(h.registerText || 'Prijave')}</a>${raspis ? ` <a href="${raspis}">Cijela objava</a>` : ''}</p>` : (raspis ? `<p class="reg"><a class="btn btn-red" href="${raspis}">Pročitaj objavu</a></p>` : '')}
</div>`;
}

// ---------- objave ----------
function postCard(p) {
  const media = p.image ? `<img src="${esc(p.image)}" alt="${esc(p.imageAlt || p.title)}" loading="lazy"${ext(p.image)}>` : art(p.art);
  return `<article class="post" data-c="${esc(p.type)}">${media}<div class="body">
<span class="label">${esc(POST_TYPE[p.type] || 'Objava')} · ${fmt(p.date)}</span>
<h3><a href="/objave/${esc(p.slug)}/">${esc(p.title)}</a></h3>
<p>${esc(p.excerpt)}</p>
<a class="more" href="/objave/${esc(p.slug)}/">Nastavi čitati</a>
</div></article>`;
}

// Traka s podacima ispod naslovne fotografije, računa se iz sadržaja
function statsBand() {
  const km = putovi.rows.reduce((sum, r) => sum + (parseFloat(String(r.km).replace(',', '.')) || 0), 0);
  const year = (String(site.founded || '').match(/\b(1[89]|20)\d{2}\b/) || [])[0];
  const items = [
    year && [year, 'godina osnutka'],
    [String(putovi.rows.length), 'planinarskih putova'],
    [km.toFixed(2).replace('.', ','), 'km staza koje održavamo'],
    [String(odsjeci.length), 'odsjeka']
  ].filter(Boolean);
  return `<section class="stats" aria-label="Društvo u brojkama"><div class="wrap"><dl>${items.map(([v, k]) => `<div><dd>${esc(v)}</dd><dt>${esc(k)}</dt></div>`).join('')}</dl></div></section>`;
}

// ---------- stranice ----------
function homePage() {
  const heroHikes = hikes.filter((h) => h.hero !== false);
  const cards = heroHikes.map((h, i) => nextCard(h, i !== 0)).join('\n');
  const noNext = `<div class="next" id="nextEmpty"${heroHikes.length ? ' hidden' : ''}><span class="label">Najbliži pohod</span><h2>Novi pohodi uskoro</h2><p>Kalendar se redovito dopunjuje, pogledajte objave.</p></div>`;
  // Naslovne fotografije: izmjenjuju se same (js/main.js), bez gumba; prva je vidljiva i bez JavaScripta
  const slides = (site.heroImages && site.heroImages.length ? site.heroImages : [site.heroImage]).filter(Boolean);
  const heroImg = slides.length ? `<div class="hero-slides" aria-hidden="true">${slides.map((src, i) => `<img class="hero-img${i === 0 ? ' on' : ''}" src="${esc(src)}" alt=""${i === 0 ? ' fetchpriority="high"' : ' decoding="async"'}${ext(src)}>`).join('')}</div><span class="hero-shade" aria-hidden="true"></span>` : '';

  const body = `<main>
<section class="hero"><div class="wrap">
<div>
<span class="label">${esc(site.heroLabel)}</span>
<h1>${esc(site.heroTitle)}</h1>
<p class="lead">${esc(site.heroLead)}</p>
<div class="hero-cta"><a class="btn btn-red" href="/kalendar-pohoda/">Kalendar pohoda</a><a class="btn btn-ghost" href="/clanstvo/">Kako postati član</a></div>
</div>
<aside aria-label="Najbliži pohod">${cards}${noNext}</aside>
</div>${heroImg}${RIDGE}</section>
${statsBand()}

<section class="block"><div class="wrap">
<div class="sec-head"><h2>Nadolazeći pohodi</h2><a href="/kalendar-pohoda/" class="label">Cijeli kalendar</a></div>
<div class="cal">${hikes.slice(0, 3).map(hikeRow).join('\n')}</div>
<p class="empty" id="calEmpty"${hikes.length ? ' hidden' : ''}>Trenutno nema najavljenih pohoda.</p>
</div></section>

<section class="block"><div class="wrap">
<div class="sec-head"><h2>Najnovije objave</h2><a href="/objave/" class="label">Sve objave</a></div>
<div class="posts">${posts.slice(0, 3).map(postCard).join('\n')}</div>
</div></section>

<section class="block range"><div class="wrap">
<div class="sec-head"><h2>Kamo dalje?</h2></div>
<div class="tiles">${site.tiles.map((t, i) => `<a class="tile pk${i % 4}" href="${esc(t.href)}">${icon(TILE_ICON[t.href])}<b>${esc(t.title)}</b><span>${esc(t.text)}</span></a>`).join('\n')}</div>
</div></section>
</main>`;
  return layout({ title: '', body, path: '/' });
}

function aboutPage() {
  const c = site.contact;
  const body = `${pageHead('O nama', site.founded, site.aboutText)}
<main class="block"><div class="wrap">
<div class="two">
<div><h2 class="h2s">${esc(site.aboutHikingTitle)}</h2>${site.aboutHiking.map((t) => `<p class="gap">${esc(t)}</p>`).join('')}</div>
<div><h2 class="h2s">${esc(site.historyTitle)}</h2><ol class="timeline">${site.history.map((h) => `<li><b>${esc(h.y)}</b><span>${esc(h.t)}</span></li>`).join('')}</ol></div>
</div></div></main>
<main class="block"><div class="wrap two">
<div><h2 class="h2s">${esc(site.board.title)}</h2><ul class="people one">${site.board.members.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div>
<div id="kontakt"><h2 class="h2s">Kontakt</h2>
<p>${esc(site.name)}<br>${c.address.map(esc).join('<br>')}</p>
<p class="gap">E-pošta: <a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>
${c.facebook ? `<p class="gap"><a href="${esc(c.facebook)}" rel="noopener">Facebook stranica društva</a></p>` : ''}
</div>
</div></main>
${(site.official || []).length ? `<main class="block" id="podaci"><div class="wrap two">
<div><h2 class="h2s">Osnovni podaci o društvu</h2><dl class="official">${site.official.map((f) => `<div><dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd></div>`).join('')}</dl>
<p class="gap"><a class="btn btn-line" href="/dokumenti/">Dokumenti društva</a></p></div>
<div>${(site.memberships || []).length ? `<h2 class="h2s">Savezi i udruženja</h2><p>Društvo je članica:</p><ul class="bullets links">${site.memberships.map((m) => `<li><a href="${esc(m.href)}" rel="noopener">${esc(m.label)}</a></li>`).join('')}</ul>` : ''}</div>
</div></main>` : ''}
${(site.bodies || []).length ? `<main class="block"><div class="wrap"><h2 class="h2s">Tijela društva</h2><div class="groups">${site.bodies.map((g) => peopleList({ title: g.title, people: g.people })).join('')}</div></div></main>` : ''}`;
  return layout({ title: 'O nama', description: site.aboutText, body, path: '/o-nama/' });
}

function odsjekPage(o) {
  const secKey = { 'vodicki-odsjek': 'vodicki', 'visokogorski-odsjek': 'visoko', markacisti: 'marka' }[o.slug];
  const sec = SECTION_LIST[secKey] || { key: '' };
  const secAll = secKey ? posts.filter((p) => p.section === secKey) : [];
  const secPosts = secAll.slice(0, 3);
  // Stavke koje počinju brojem ("7 vodiča A standarda") prikazuju se s istaknutim brojem
  const facts = (o.items || []).map((i) => {
    const m = String(i).match(/^(\d+)\s+(.+)$/);
    return m ? `<li class="num"><b>${esc(m[1])}</b><span>${esc(m[2])}</span></li>` : `<li><span>${esc(i)}</span></li>`;
  }).join('');
  const body = `${pageHead(o.title, o.label, o.text)}
<main class="block"><div class="wrap">
<div class="odsjek-top">
<div class="odsjek-intro">${(o.more || []).map((t) => `<p>${esc(t)}</p>`).join('')}</div>
<aside class="odsjek-card" aria-label="Ukratko">
<h2 class="label">Ukratko</h2>
<ul class="odsjek-facts">${facts}</ul>
${o.link ? `<a class="btn btn-red" href="${esc(o.link.href)}">${esc(o.link.label)}</a>` : ''}
</aside>
</div>
<div class="groups">${o.groups.map(peopleList).join('')}</div>
${(o.documents || []).length ? `<section class="recent"><div class="sec-head"><h2>Dokumenti odsjeka</h2></div><div class="docs">${o.documents.map((d) => docLink(d.title, d.file)).join('')}</div></section>` : ''}
${secPosts.length ? `<section class="recent"><div class="sec-head"><h2>Iz rada odsjeka</h2><a href="/objave/${sec.key}/" class="label">Sve objave odsjeka (${secAll.length})</a></div>
<div class="posts">${secPosts.map(postCard).join('\n')}</div></section>` : ''}
</div></main>`;
  return layout({ title: o.title, description: o.text, body, path: `/${o.slug}/` });
}

function calendarPage() {
  const recent = posts.filter((p) => p.type === 'izvjestaj').slice(0, 3);
  const yearPlans = ((dokumenti.groups || []).find((g) => /kalendar/i.test(g.title)) || { items: [] }).items;
  const body = `${pageHead('Kalendar pohoda', '', 'Najavljeni pohodi društva. Pohodi kojima je datum prošao sami nestaju s popisa.')}
<main class="block"><div class="wrap">
<div class="chips" role="group" aria-label="Filtar pohoda" data-for="cal">
<button class="chip" data-f="all" aria-pressed="true">Svi</button>
<button class="chip" data-f="vodicki" aria-pressed="false">Vodički</button>
<button class="chip" data-f="visoko" aria-pressed="false">Visokogorski</button>
<button class="chip" data-f="marka" aria-pressed="false">Markacisti</button>
</div>
<div class="cal" id="cal">${hikes.map(hikeRow).join('\n')}</div>
<p class="empty" id="calEmpty"${hikes.length ? ' hidden' : ''}>Trenutno nema najavljenih pohoda u ovoj kategoriji.</p>
${yearPlans.length ? `<section class="recent"><div class="sec-head"><h2>Godišnji planovi pohoda</h2><a href="/dokumenti/#kalendari-pohoda" class="label">Svi kalendari</a></div><div class="docs">${yearPlans.slice(0, 3).map((d) => docLink(d.title, d.file)).join('')}</div></section>` : ''}
${recent.length ? `<section class="recent"><div class="sec-head"><h2>Nedavno smo bili</h2><a href="/objave/izvjestaji/" class="label">Svi izvještaji</a></div>
<div class="posts">${recent.map(postCard).join('\n')}</div></section>` : ''}
</div></main>`;
  return layout({ title: 'Kalendar pohoda', description: 'Kalendar pohoda Planinarskog društva Pazinka.', body, path: '/kalendar-pohoda/' });
}

function trailsPage() {
  const body = `${pageHead(putovi.title, '', putovi.intro)}
<main class="block"><div class="wrap">
<div class="table-wrap"><table class="trails">
<thead><tr><th>Oznaka</th><th>Put</th><th>Planina</th><th>Duljina</th><th>Hod</th></tr></thead>
<tbody>${putovi.rows.map((r) => `<tr><td><span class="blaze-num">${esc(r.mark)}</span></td><td>${esc(r.name)}</td><td>${esc(r.mountain)}</td><td>${esc(r.km)} km</td><td>${esc(r.time)} h</td></tr>`).join('')}</tbody>
</table></div>
${putovi.gpsUrl ? `<p class="gap"><a class="btn btn-red" href="${esc(putovi.gpsUrl)}" rel="noopener">${icon('route', 'ico-btn')}${esc(putovi.gpsLabel || 'GPS tragovi')}</a></p>` : ''}
</div></main>`;
  return layout({ title: putovi.title, description: putovi.intro, body, path: '/planinarski-putovi/' });
}

// Karta skloništa (OpenStreetMap) i poveznice; prikazuje se samo kad su upisane koordinate
function shelterMap() {
  const lat = Number(skloniste.lat), lon = Number(skloniste.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return '';
  const d = 0.02;
  const bbox = [lon - d, lat - d * 0.6, lon + d, lat + d * 0.6].map((n) => n.toFixed(4)).join('%2C');
  const embed = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lon}`;
  const osm = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`;
  const nav = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
  const coord = `N ${lat.toFixed(4)} E ${lon.toFixed(4)}`;
  return `<section class="shelter-map" aria-labelledby="kakoDo">
<div class="sec-head"><h2 id="kakoDo">Gdje se nalazi</h2></div>
<div class="map-box">
<div class="map-frame" data-map-src="${esc(embed)}" data-map-title="Karta: položaj skloništa ${esc(skloniste.title)}">
<p>Karta se učitava s OpenStreetMapa tek na vaš zahtjev. Tada OpenStreetMap vidi vašu IP adresu.</p>
<button type="button" class="btn btn-line" data-map-load>Prikaži kartu</button>
</div>
<div class="map-info">
<span class="label">Koordinate</span>
<p class="coord">${coord}</p>
<p class="map-links"><a class="btn btn-red" href="${esc(nav)}" rel="noopener">Upute za put</a><a class="btn btn-line" href="${esc(osm)}" rel="noopener">Veća karta</a></p>
<p class="map-note">Upute za put vode do najbliže ceste; ostatak je pješice, planinarskim putem.</p>
</div>
</div>
</section>`;
}

function shelterPage() {
  const media = skloniste.image ? `<img src="${esc(skloniste.image)}" alt="${esc(skloniste.imageAlt || skloniste.title)}"${ext(skloniste.image)}>` : SHELTER_ART;
  const body = `${pageHead('Sklonište ' + skloniste.title, skloniste.label, '')}
<main class="block"><div class="wrap">
<div class="shelter">${media}<div class="txt">
<p>${md(skloniste.text)}</p>${(skloniste.more || []).map((t) => `<p class="gap">${md(t)}</p>`).join('')}
<dl>${skloniste.facts.map((f) => `<dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd>`).join('')}</dl>
</div></div>
${shelterMap()}
</div></main>`;
  return layout({ title: 'Sklonište ' + skloniste.title, description: skloniste.text, body, path: '/skloniste-kremenjak/' });
}

// Pristupnica: preuzimanje (PDF, Word) i slanje e-poštom
function fileSize(href) {
  const f = path.join(root, String(href || '').replace(/^\//, ''));
  if (!href || /^https?:/.test(href) || !fs.existsSync(f)) return '';
  const kb = fs.statSync(f).size / 1024;
  return kb > 1024 ? `${(kb / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.round(kb)} kB`;
}
function joinCta() {
  const dl = [[clanstvo.formPdf, 'PDF', 'btn-red'], [clanstvo.formDoc, 'Word', 'btn-line']].filter(([h]) => h)
    .map(([h, t, cls]) => { const sz = fileSize(h); return `<a class="btn ${cls}" href="${esc(h)}" download>${icon('notice', 'ico-btn')}Preuzmi pristupnicu (${t}${sz ? `, ${sz}` : ''})</a>`; }).join('');
  const mail = `<a class="btn btn-line" href="mailto:${esc(site.contact.email)}?subject=${encodeURIComponent('Pristupnica za članstvo')}">Pošalji ispunjenu e-poštom</a>`;
  return `<div class="join-cta">${dl ? `<p class="join-dl">${dl}</p>` : ''}<p class="join-mail">${mail}<span>na ${esc(site.contact.email)}</span></p></div>`;
}

function membershipPage() {
  const body = `${pageHead(clanstvo.title, '', '')}
<main class="block"><div class="wrap">
<ol class="steps">${clanstvo.steps.map((s) => `<li><b>${esc(s.title)}</b><span>${esc(s.text)}</span></li>`).join('')}</ol>
${joinCta()}
<div class="join-info">
<div><h3>${esc(clanstvo.categoriesTitle)}</h3>${clanstvo.categoriesNote ? `<p class="intro">${esc(clanstvo.categoriesNote)}</p>` : ''}<dl class="prices">${clanstvo.categories.map((c) => `<div><dt>${esc(c.name)}<small>${esc(c.note)}</small></dt><dd>${esc(c.price)}</dd></div>`).join('')}</dl></div>
<div><h3>${esc(clanstvo.benefitsTitle)}</h3><ul class="benefits">${clanstvo.benefits.map((b) => `<li>${md(b)}</li>`).join('')}</ul>
${(clanstvo.duties || []).length ? `<h3 class="gap2">${esc(clanstvo.dutiesTitle || 'Dužnosti člana')}</h3><ul class="benefits">${clanstvo.duties.map((b) => `<li>${md(b)}</li>`).join('')}</ul>` : ''}</div>
</div>
${(clanstvo.notes || []).length ? `<div class="notes">${clanstvo.notes.map((n) => `<p>${md(n)}</p>`).join('')}</div>` : ''}
</div></main>`;
  return layout({ title: clanstvo.title, description: 'Članarina, povlastice i upis u Planinarsko društvo Pazinka.', body, path: '/clanstvo/' });
}

// Popis objava s listanjem: /objave/ i /objave/<popis>/, dalje /stranica/2/ ...
function listNav(active) {
  return `<nav class="chips list-nav" aria-label="Vrste objava"><a class="chip" href="/objave/"${!active ? ' aria-current="page"' : ''}>Sve</a>${LISTS.map((l) => `<a class="chip${l.section ? ' sec' : ''}" href="/objave/${l.key}/"${active === l.key ? ' aria-current="page"' : ''}>${esc(l.label)}</a>`).join('')}</nav>`;
}
function pager(base, n, total) {
  if (total < 2) return '';
  const href = (k) => (k === 1 ? base : `${base}stranica/${k}/`);
  const nums = [...new Set([1, n - 2, n - 1, n, n + 1, n + 2, total])].filter((k) => k >= 1 && k <= total).sort((a, b) => a - b);
  let prev = 0, links = '';
  for (const k of nums) { if (k - prev > 1) links += '<span class="gap-dots">…</span>'; links += k === n ? `<span class="cur" aria-current="page">${k}</span>` : `<a href="${href(k)}">${k}</a>`; prev = k; }
  return `<nav class="pager" aria-label="Stranice">${n > 1 ? `<a class="pg" href="${href(n - 1)}">← Novije</a>` : '<span></span>'}<span class="nums">${links}</span>${n < total ? `<a class="pg" href="${href(n + 1)}">Starije →</a>` : '<span></span>'}</nav>`;
}
function listPages(list) {
  const items = list ? posts.filter(list.test) : posts;
  const base = list ? `/objave/${list.key}/` : '/objave/';
  const title = list ? list.title : 'Objave';
  const lead = list ? `${items.length} objava, od najnovije prema starijima.` : `Raspisi, izvještaji i novosti društva od ${posts.length ? posts[posts.length - 1].date.slice(0, 4) : ''}. do danas: ukupno ${posts.length} objava.`;
  const total = Math.max(1, Math.ceil(items.length / PER_PAGE));
  for (let n = 1; n <= total; n++) {
    const chunk = items.slice((n - 1) * PER_PAGE, n * PER_PAGE);
    const pth = n === 1 ? base : `${base}stranica/${n}/`;
    const body = `${pageHead(title, n > 1 ? `Stranica ${n} od ${total}` : '', lead, list ? [['/objave/', 'Objave']] : [])}
<main class="block"><div class="wrap">
<form class="search" role="search" action="/objave/" onsubmit="return false"><label for="q" class="sr-only">Pretraži objave</label><input id="q" type="search" placeholder="Pretraži sve objave (npr. Učka, Triglav, 2019)" autocomplete="off"><span class="search-ico">${icon('compass', 'ico')}</span></form>
<div id="searchResults" class="search-results" hidden aria-live="polite"></div>
<div id="listing">
${listNav(list && list.key)}
<div class="posts">${chunk.map(postCard).join('\n')}</div>
${pager(base, n, total)}
</div>
</div></main>`;
    page(pth, layout({ title: n > 1 ? `${title}, stranica ${n}` : title, description: lead, body, path: pth }));
  }
}

function postPage(p) {
  const i = posts.indexOf(p);
  const newer = posts[i - 1], older = posts[i + 1];
  const navLink = (q, cls, dir) => q ? `<a class="${cls}" href="/objave/${esc(q.slug)}/"><small>${dir}</small><span>${esc(q.title)}</span></a>` : '<span></span>';
  const sec = SECTION_LIST[p.section];
  const crumbs = [['/objave/', 'Objave']];
  if (sec) crumbs.push([`/objave/${sec.key}/`, sec.label]);
  // Sažetak se ne ponavlja ako je to samo početak teksta
  const plain = (t) => String(t).replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, '').replace(/^(## |- )/, '').replace(/\s+/g, ' ').trim();
  const lead = plain(p.excerpt || '').replace(/…$/, '').slice(0, 50);
  const startText = (p.body || []).slice(0, 4).map(plain).join(' ');
  const showLead = p.excerpt && lead.length > 10 && !startText.includes(lead);
  const body = `${pageHead(p.title, `${POST_TYPE[p.type] || 'Objava'} · ${fmt(p.date)}${sec ? ` · ${sec.label}` : ''}`, '', crumbs)}
<main class="block"><div class="wrap">
<article class="article">
${showLead ? `<p class="article-lead">${esc(p.excerpt)}</p>` : ''}
${p.image ? `<figure class="article-img"><img src="${esc(p.image)}" alt="${esc(p.imageAlt || p.title)}"${ext(p.image)}></figure>` : ''}
${bodyHtml(p.body)}
${(p.attachments || []).length ? `<section class="attach"><h2>Prilozi</h2><div class="docs">${p.attachments.map((a) => docLink(a.title, a.file)).join('')}</div></section>` : ''}
</article>
${(p.gallery || []).length ? `<section class="post-gallery"><h2 class="h2s">Fotografije</h2>${galleryHtml(p.gallery, p.title)}</section>` : ''}
<nav class="post-nav" aria-label="Druge objave">${navLink(newer, 'newer', '← Novija objava')}${navLink(older, 'older', 'Starija objava →')}</nav>
<p class="post-back"><a class="btn btn-line" href="/objave/">Sve objave</a></p>
</div></main>`;
  return layout({ title: p.title, description: p.excerpt, body, path: `/objave/${p.slug}/`, image: p.image });
}

const slugify = (t) => String(t).toLowerCase().replace(/[čć]/g, 'c').replace(/š/g, 's').replace(/ž/g, 'z').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function documentsPage() {
  const groups = dokumenti.groups || [];
  const body = `${pageHead(dokumenti.title, '', dokumenti.intro || '')}
<main class="block"><div class="wrap">
<nav class="chips list-nav" aria-label="Skupine dokumenata">${groups.map((g) => `<a class="chip" href="#${slugify(g.title)}">${esc(g.title)}</a>`).join('')}</nav>
${groups.map((g) => `<section class="doc-group" id="${slugify(g.title)}"><div class="sec-head"><h2>${esc(g.title)}</h2><span class="label">${g.items.length}</span></div><div class="docs">${g.items.map((d) => docLink(d.title, d.file)).join('')}</div></section>`).join('\n')}
</div></main>`;
  return layout({ title: dokumenti.title, description: dokumenti.intro, body, path: '/dokumenti/' });
}
function galleryPage() {
  const body = `${pageHead(galerija.title, `${(galerija.images || []).length} fotografija`, galerija.intro || '', [['/o-nama/', 'O nama']])}
<main class="block"><div class="wrap">
${galleryHtml(galerija.images, galerija.title)}
<p class="gap">Još fotografija nalazi se u <a href="/objave/izvjestaji/">izvještajima s pohoda</a> i na <a href="${esc(site.contact.facebook || '/')}" rel="noopener">Facebook stranici društva</a>.</p>
</div></main>`;
  return layout({ title: galerija.title, description: galerija.intro, body, path: '/fotogalerija/', image: (galerija.images || [])[0] });
}
function educationPage() {
  const items = (edukacije.items || []).map((sl) => posts.find((p) => p.slug === sl)).filter(Boolean);
  const body = `${pageHead(edukacije.title, 'Visokogorski odsjek', '', [['/visokogorski-odsjek/', 'Visokogorski odsjek']])}
<main class="block"><div class="wrap">
<div class="article">${(edukacije.intro || []).map((t) => `<p>${md(t)}</p>`).join('')}</div>
<div class="posts">${items.map(postCard).join('\n')}</div>
</div></main>`;
  return layout({ title: edukacije.title, description: (edukacije.intro || [])[0], body, path: '/edukacije/' });
}

function notFoundPage() {
  const body = `<main class="lost"><div class="wrap">
<svg class="lost-art" viewBox="0 0 320 200" aria-hidden="true"><path class="m1" d="M0 170 L70 90 L110 130 L170 50 L240 140 L280 110 L320 150 L320 200 L0 200Z"/><path class="m3" d="M0 190 L90 160 L180 186 L260 164 L320 180 L320 200 L0 200Z"/><path d="M170 50 L184 70 L178 67 L172 75 L165 68 L158 72Z" fill="var(--paint)"/><g transform="translate(222 92)"><rect x="-3" y="0" width="6" height="92" fill="var(--muted)"/><path d="M0 8 h46 l12 11 l-12 11 h-46z" fill="var(--surface)" stroke="var(--line)"/><path d="M0 36 h-46 l-12 11 l12 11 h46z" fill="var(--surface)" stroke="var(--line)"/><text x="22" y="25" text-anchor="middle" font-size="16" font-weight="700" fill="var(--red)">?</text><text x="-24" y="53" text-anchor="middle" font-size="16" font-weight="700" fill="var(--red)">?</text></g></svg>
<span class="label">Greška 404</span>
<h1>Izgubili ste markaciju</h1>
<p class="lead">Ova staza ne postoji ili je premještena. Vratite se na zadnju poznatu točku.</p>
<p class="lost-cta"><a class="btn btn-red" href="/">Početna stranica</a><a class="btn btn-line" href="/kalendar-pohoda/">Kalendar pohoda</a></p>
</div></main>`;
  return layout({ title: 'Stranica nije pronađena', body });
}

// ---------- pisanje ----------
const write = (rel, content) => {
  const f = path.join(dist, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
};

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
for (const d of ['css', 'js', 'images', 'fonts', 'admin', 'dokumenti']) {
  if (fs.existsSync(path.join(root, d))) fs.cpSync(path.join(root, d), path.join(dist, d), { recursive: true });
}

const urls = [];
const page = (p, html) => { urls.push(p); write(p === '/' ? 'index.html' : `${p.replace(/^\//, '')}index.html`, html); };

page('/', homePage());
page('/o-nama/', aboutPage());
odsjeci.forEach((o) => page(`/${o.slug}/`, odsjekPage(o)));
page('/kalendar-pohoda/', calendarPage());
page('/planinarski-putovi/', trailsPage());
page('/skloniste-kremenjak/', shelterPage());
page('/clanstvo/', membershipPage());
listPages(null);
LISTS.forEach((l) => listPages(l));
posts.forEach((p) => page(`/objave/${p.slug}/`, postPage(p)));
page('/dokumenti/', documentsPage());
page('/fotogalerija/', galleryPage());
page('/edukacije/', educationPage());
page('/kolacici/', cookiesPage());
// Indeks za tražilicu objava (naslov, datum, adresa, sažetak)
write('objave/indeks.json', JSON.stringify(posts.map((p) => [p.slug, p.date, p.title, String(p.excerpt || '').slice(0, 160), POST_TYPE[p.type] || ''])));
// Preusmjeravanja sa starog sitea (WordPress) na nove adrese; Cloudflare Pages čita dist/_redirects
const redirectLines = Object.entries(stareAdrese)
  // /wp-content/... (stare slike i dokumenti) rješava Pages funkcija u functions/wp-content/, jer ih ima previše za _redirects
  .filter(([from, to]) => from !== to.split('#')[0] && !urls.includes(from) && /^\/[^\s]*$/.test(from) && !from.startsWith('/wp-content/'))
  .flatMap(([from, to]) => {
    // adrese s hrvatskim slovima: i izvorni i kodirani oblik (preglednik šalje kodirano)
    const enc = encodeURI(decodeURI(from));
    const oblici = enc !== from ? [enc, from] : [from];
    // i bez kose crte na kraju (stare poveznice s Facebooka i drugih stranica)
    const bez = oblici.filter((f) => f.length > 1 && f.endsWith('/')).map((f) => f.slice(0, -1)).filter((f) => !urls.includes(f + '/'));
    return [...oblici.map((f) => `${f} ${to} 301`), ...bez.map((f) => `~${f} ${to} 301`)];
  });
// Cloudflare Pages čita najviše 2000 statičkih pravila: oblici bez kose crte (~) su manje važni i otpadaju prvi
{
  const glavna = redirectLines.filter((l) => !l.startsWith('~'));
  const dodatna = redirectLines.filter((l) => l.startsWith('~')).map((l) => l.slice(1));
  const mjesta = Math.max(0, 2000 - glavna.length);
  if (dodatna.length > mjesta) console.warn(`Upozorenje: ${dodatna.length - mjesta} preusmjeravanja bez kose crte izostavljeno (ograničenje 2000)`);
  if (glavna.length > 2000) console.warn(`Upozorenje: ${glavna.length} statičkih preusmjeravanja, Cloudflare čita samo prvih 2000`);
  redirectLines.splice(0, redirectLines.length, ...glavna, ...dodatna.slice(0, mjesta));
}
// Ostale WordPress adrese koje Google može imati u indeksu (arhive, oznake, galerije, autori)
const godine = Array.from({ length: new Date().getFullYear() - 2010 }, (_, i) => `/${2011 + i}/* /objave/ 301`);
redirectLines.push(
  // stare karte stranice (Google Search Console ih zna) -> nova karta stranice
  ...['/sitemap_index.xml', '/wp-sitemap.xml', '/post-sitemap.xml', '/page-sitemap.xml', '/category-sitemap.xml', '/post_tag-sitemap.xml',
    '/addl-sitemap.xml', '/bwg_gallery-sitemap.xml', '/media-tags-sitemap.xml', '/post-archive-sitemap.xml', '/sitemap.rss'].map((s) => `${s} /sitemap.xml 301`),
  '/3d-flip-book /objave/skola-planinarskog-skijanja-2023/ 301', '/feed / 301',
  '/category/* /objave/ 301', '/page/* /objave/ 301', '/tag/* /objave/ 301', '/author/* /objave/ 301',
  '/feed/* / 301', '/comments/* / 301', '/wp-admin/* /admin/ 302',
  '/bwg_gallery/* /fotogalerija/ 301', '/bwg_share/* /fotogalerija/ 301', '/media-tags/* /fotogalerija/ 301',
  '/3d-flip-book/* /objave/skola-planinarskog-skijanja-2023/ 301', ...godine,
);
write('_redirects', redirectLines.join('\n') + '\n');
// Pages funkcija samo za stare datoteke; sve ostalo ostaje statično (besplatno i neograničeno)
write('_routes.json', JSON.stringify({ version: 1, include: ['/wp-content/*'], exclude: [] }) + '\n');
write('404.html', notFoundPage());
write('favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${LOGO_INNER}</svg>\n`);

if (site.noindex || !site.url) {
  write('robots.txt', 'User-agent: *\nDisallow: /\n');
} else {
  const base = site.url.replace(/\/$/, '');
  write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map((u) => `<url><loc>${base}${u}</loc></url>`).join('\n') + '\n</urlset>\n');
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
}

console.log(`Gotovo: ${urls.length} stranica, ${hikes.length} pohoda, ${posts.length} objava, ${redirectLines.length} preusmjeravanja, izlaz u dist/ (datum izgradnje ${todayIso})`);
