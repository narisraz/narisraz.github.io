'use strict';
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion:reduce)');
const borne = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;

/* ---- Mesure des visites (PostHog) : ni cookie, ni bibliothèque ----
   L'identifiant ne vit que le temps de la page : une page ouverte = une visite. Aucun texte saisi ni nom n'est envoyé.
   Ouvrir une fois le site avec ?moi exclut ce navigateur du comptage. */
const PROJET = 'phc_yPvjCYGbEsWvrv44gXPqrrXdYtPDzUg6STrQqCo75qii', RECEPTION = 'https://eu.i.posthog.com/i/v0/e/';
const compte = (() => {
  if (location.hostname !== 'narisraz.github.io' || navigator.webdriver) return false;
  try { if (new URLSearchParams(location.search).has('moi')) localStorage.setItem('moi', '1'); return !localStorage.getItem('moi'); } catch { return true; }
})();
/* UUID v7 : PostHog lit l'heure de début de visite dans l'identifiant */
const uuid7 = () => {
  const o = crypto.getRandomValues(new Uint8Array(16)); let t = Date.now();
  for (let i = 5; i >= 0; i--) { o[i] = t % 256; t = Math.floor(t / 256); }
  o[6] = o[6] & 15 | 112; o[8] = o[8] & 63 | 128;
  return [...o].map(x => x.toString(16).padStart(2, '0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
};
const visite = compte && uuid7(), venue = {};
if (compte) for (const [k, v] of new URLSearchParams(location.search)) if (k.startsWith('utm_')) venue[k] = v;
function suis(event, plus) {
  if (!compte) return;
  let source = '$direct'; try { source = new URL(document.referrer).hostname; } catch { /* venue directe */ }
  const corps = JSON.stringify({ api_key: PROJET, event, distinct_id: visite, timestamp: new Date().toISOString(), properties: {
    produit: 'portfolio', environnement: 'prod', $process_person_profile: false, $session_id: visite, $window_id: visite,
    $host: location.host, $pathname: location.pathname, $current_url: location.origin + location.pathname,
    $referrer: document.referrer || '$direct', $referring_domain: source, ...venue,
    $raw_user_agent: navigator.userAgent, $browser_language: navigator.language,
    $device_type: matchMedia('(pointer:coarse)').matches ? (Math.min(screen.width, screen.height) < 600 ? 'Mobile' : 'Tablet') : 'Desktop',
    $screen_width: screen.width, $screen_height: screen.height, $viewport_width: innerWidth, $viewport_height: innerHeight, ...plus } });
  try { navigator.sendBeacon(RECEPTION, corps); } catch { /* la mesure ne gêne jamais la page */ }
}

/* ---- Ressorts : un seul moteur pour toute la page ---- */
const reglage = { k: 420, z: .8 };
class Ressort {
  constructor(x = 0) { this.x = this.cible = x; this.v = 0; }
  pas(dt) {
    if (calme.matches) { this.x = this.cible; this.v = 0; return; }
    const { k, z } = reglage, c = 2 * z * Math.sqrt(k);
    for (let i = 0; i < 4; i++) { const h = dt / 4; this.v += (-k * (this.x - this.cible) - c * this.v) * h; this.x += this.v * h; }
  }
  get repos() { return Math.abs(this.x - this.cible) < .05 && Math.abs(this.v) < .5; }
}
const actifs = new Set(); let tour = 0, avant = 0;
function boucle(t) {
  const dt = Math.min(.032, (t - avant) / 1000 || .016); avant = t;
  for (const f of actifs) if (f(dt) === false) actifs.delete(f);
  tour = actifs.size ? requestAnimationFrame(boucle) : 0;
}
function anime(f) { actifs.add(f); if (!tour) { avant = performance.now(); tour = requestAnimationFrame(boucle); } }

/* ---- Les cinq lettres : nom en accueil, menu ensuite ---- */
const accueil = $('#accueil');
const lettres = $$('#lettres a').map(el => ({ el, x: new Ressort(), y: new Ressort(), r: new Ressort(), px: 0, py: 0 }));
let places = [], cases = [], prise = null, avancee = 0;
function mesure() {
  const sy = scrollY;
  places = $$('.places i').map(e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top + sy, w: b.width, h: b.height }; });
  cases = $$('.cases i').map(e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; });
  lettres.forEach((l, i) => {
    const vb = $('svg', l.el).viewBox.baseVal, p = places[i];
    l.el.style.width = p.w + 'px'; l.el.style.height = p.h + 'px';
    $('svg', l.el).setAttribute('preserveAspectRatio', Math.abs(p.w / p.h - vb.width / vb.height) < .02 ? 'xMidYMid' : 'none');
  });
  peindre();
}
function peindre() {
  avancee = borne(scrollY / (accueil.offsetHeight * .62), 0, 1);
  $('#voile').style.setProperty('--p', borne((avancee - .8) * 5, 0, 1));
  lettres.forEach((l, i) => {
    const p = places[i], c = cases[i], t0 = borne(avancee * 1.35 - i * .07, 0, 1), t = t0 * t0 * (3 - 2 * t0);
    const x = mix(p.x, c.x, t) + l.x.x, y = mix(p.y - scrollY, c.y, t) + l.y.x;
    const w = mix(1, c.w / p.w, t), h = mix(1, c.h / p.h, t);
    l.cx = x + p.w * w / 2; l.cy = y + p.h * h / 2;
    l.el.style.transform = `translate(${x}px,${y}px) translate(${p.w * w / 2}px,${p.h * h / 2}px) rotate(${l.r.x}deg) translate(${-p.w * w / 2}px,${-p.h * h / 2}px) scale(${w},${h})`;
  });
}
function vieLettres(dt) {
  lettres.forEach((l, i) => {
    let ox = 0, oy = 0;
    if (prise && prise.l !== l) {
      const p = places[i], g = prise.l, dx = p.x + p.w / 2 - g.cx, dy = p.y - scrollY + p.h / 2 - g.cy, d = Math.hypot(dx, dy) || 1, zone = p.h * .95;
      if (d < zone) { ox = dx / d * (zone - d) * .8; oy = dy / d * (zone - d) * .8; }
    }
    if (prise && prise.l === l) { ox = prise.dx; oy = prise.dy; l.r.cible = borne(l.x.v * .02, -28, 28); }
    else l.r.cible = borne(ox * .12, -18, 18);
    l.x.cible = ox; l.y.cible = oy; l.x.pas(dt); l.y.pas(dt); l.r.pas(dt);
  });
  peindre();
  if (!prise && lettres.every(l => l.x.repos && l.y.repos && l.r.repos)) return false;
}
function secoue(force = 1) {
  lettres.forEach((l, i) => { l.y.v -= (900 + i * 160) * force; l.r.v += (i % 2 ? -1 : 1) * 260 * force; });
  anime(vieLettres);
}
lettres.forEach(l => {
  l.el.addEventListener('dragstart', e => e.preventDefault());
  l.el.addEventListener('pointerdown', e => {
    if (avancee > .15 || e.button) return;
    prise = { l, sx: e.clientX - l.x.x, sy: e.clientY - l.y.x, dx: l.x.x, dy: l.y.x, bouge: false };
    l.el.setPointerCapture(e.pointerId); l.el.classList.add('prise'); anime(vieLettres);
  });
  l.el.addEventListener('pointermove', e => {
    if (prise?.l !== l) return;
    prise.dx = e.clientX - prise.sx; prise.dy = e.clientY - prise.sy;
    if (Math.hypot(prise.dx, prise.dy) > 6) prise.bouge = true;
  });
  const lache = () => { if (prise?.l !== l) return; l.glisse = prise.bouge; prise = null; l.el.classList.remove('prise'); setTimeout(() => l.glisse = false, 50); };
  l.el.addEventListener('pointerup', lache); l.el.addEventListener('pointercancel', lache);
  l.el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !prise && avancee < .15) { l.r.v += 160; l.y.v -= 260; anime(vieLettres); } });
  l.el.addEventListener('click', e => {
    e.preventDefault(); if (l.glisse) return;
    suis('lettre_ouverte', { lettre: l.el.getAttribute('aria-label') });
    ouvre(l);
  });
});
/* la couleur de la lettre inonde l'écran puis devient le fond de sa section */
const deluge = $('#deluge');
async function ouvre(l) {
  const but = $(l.el.getAttribute('href'));
  const va = () => { scrollTo({ top: but.getBoundingClientRect().top + scrollY - 63, behavior: 'instant' }); but.focus({ preventScroll: true }); };
  if (calme.matches) return va();
  deluge.style.cssText = `visibility:visible;background:${getComputedStyle(but).backgroundColor}`;
  const c = `at ${l.cx}px ${l.cy}px`, R = Math.hypot(innerWidth, innerHeight);
  await deluge.animate([{ clipPath: `circle(0 ${c})` }, { clipPath: `circle(${R}px ${c})` }], { duration: 420, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' }).finished;
  va(); peindre();
  await deluge.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(100% 0 0 0)' }], { duration: 380, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished;
  deluge.style.cssText = ''; deluge.getAnimations().forEach(a => a.cancel());
}
addEventListener('scroll', () => { if (!actifs.has(vieLettres)) peindre(); }, { passive: true });
const guetteur = new IntersectionObserver(es => es.forEach(e => {
  const l = $(`#lettres a[href="#${e.target.id}"]`);
  if (e.isIntersecting) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
}), { rootMargin: '-45% 0px -54% 0px' });
$$('.bande').forEach(s => guetteur.observe(s));

/* ---- N : la phrase devient une appli ---- */
const TYPES = { mobile: 'une appli mobile', web: 'un site web', agent: 'un agent IA' };
const METIERS = {
  salon: { nom: 'un salon de coiffure', titre: 'Salon Lina', url: 'salon-lina.fr', c: '#a3275f', choses: [['Coupe', 32], ['Couleur', 58], ['Barbe', 18]], gens: ['Awa', 'Jules', 'Inès'] },
  resto: { nom: 'un restaurant', titre: 'Chez Paul', url: 'chez-paul.fr', c: '#b3261e', choses: [['Menu midi', 19], ['Menu soir', 34], ['Brunch', 26]], gens: ['Famille Roy', 'Karim', 'Léa'] },
  ecole: { nom: 'une école de musique', titre: 'Do Ré', url: 'do-re.fr', c: '#4a3bb8', choses: [['Piano', 30], ['Guitare', 28], ['Chant', 25]], gens: ['Noé', 'Sarah', 'Tom'] },
  boutique: { nom: 'une boutique', titre: 'Fil & Lin', url: 'fil-et-lin.fr', c: '#0b6b57', choses: [['Chemise', 49], ['Nappe', 35], ['Tablier', 22]], gens: ['Emma', 'Louis', 'Rania'] },
  sport: { nom: 'un club de sport', titre: 'Club Nord', url: 'club-nord.fr', c: '#1f4fbf', choses: [['Yoga', 12], ['Boxe', 15], ['Natation', 10]], gens: ['Hugo', 'Maya', 'Adam'] },
};
const BESOINS = { rdv: 'prend les réservations', vente: 'vend en ligne', clients: 'suit les clients', ia: 'répond aux questions' };
const champs = { type: $('#p-type'), metier: $('#p-metier'), besoin: $('#p-besoin') };
for (const [k, v] of Object.entries(TYPES)) champs.type.add(new Option(v, k));
for (const [k, v] of Object.entries(METIERS)) champs.metier.add(new Option(v.nom, k));
for (const [k, v] of Object.entries(BESOINS)) champs.besoin.add(new Option(v, k));
const appareil = $('#appareil'), ecran = $('#ecran'), etapes = $$('#etapes li');
let suite = [];
const euro = n => n + ' €';
const VUES = {
  rdv: m => `<div class="grille">${m.choses.map((c, i) => `<button type="button" class="w tuile" data-choix="chose" data-v="${c[0]}" aria-pressed="${!i}"><b>${c[0]}</b><span>${euro(c[1])}</span></button>`).join('')}</div>
    <div class="grille trois">${['9 h 30', '11 h', '14 h', '15 h 30', '17 h', '18 h'].map((h, i) => `<button type="button" class="w tuile creneau" data-choix="heure" data-v="${h}" aria-pressed="${i === 2}">${h}</button>`).join('')}</div>
    <button type="button" class="w plein" data-act="reserver">Réserver</button>`,
  vente: m => `<div class="grille">${m.choses.map(c => `<button type="button" class="w tuile" data-act="ajouter" data-prix="${c[1]}"><b>${c[0]}</b><span>${euro(c[1])}</span></button>`).join('')}</div>
    <button type="button" class="w plein" data-act="payer">Panier : 0 €</button>`,
  clients: m => `<div class="grille">${m.gens.map((g, i) => `<button type="button" class="w tuile" data-act="relancer"><b>${g}</b><span>${['Relancer', 'Relancer', 'Relancer'][i]}</span></button>`).join('')}</div>
    <div class="w plein" data-reste="3">3 clients à relancer</div>`,
};
/* un agent IA : la même demande, menée en conversation */
const DIALOGUES = {
  rdv: m => [['Une place demain ?', `Oui, à 14 h pour « ${m.choses[0][0]} ». Je réserve ?`], ['Oui, réserve', 'C’est noté : demain à 14 h.']],
  vente: m => [[`Combien pour « ${m.choses[0][0]} » ?`, `${euro(m.choses[0][1])}. Je l’ajoute à votre commande ?`], ['Oui, ajoute', `C’est fait. Total : ${euro(m.choses[0][1])}.`]],
  clients: m => [['Qui dois-je relancer ?', `${m.gens[0]}, ${m.gens[1]} et ${m.gens[2]}.`], ['Écris-leur', 'Trois messages prêts. Je les envoie ?'], ['Envoie', 'C’est parti.']],
  ia: m => [['Quels sont vos tarifs ?', m.choses.map(c => `${c[0]} : ${euro(c[1])}`).join('<br>')], ['De la place aujourd’hui ?', `Oui, il reste 14 h pour « ${m.choses[0][0]} ».`]],
};
const vueDialogue = (m, b) => `<div class="w bulle">Bonjour, ${b === 'clients' ? 'je suis vos clients avec vous.' : `ici ${m.titre}. Que puis-je faire ?`}</div>
    <button type="button" class="w plein" data-act="demander" data-n="0">${DIALOGUES[b](m)[0][0]}</button>`;
function choix() { return { type: champs.type.value, metier: METIERS[champs.metier.value], besoin: champs.besoin.value }; }
function phrase() { return `${TYPES[champs.type.value]} pour ${choix().metier.nom} qui ${BESOINS[champs.besoin.value]}`; }
function construit() {
  suite.forEach(clearTimeout); suite = [];
  const { type, metier: m, besoin } = choix();
  $('#brief').textContent = `Bonjour Naris, je veux ${phrase()}.`;
  appareil.classList.toggle('web', type === 'web'); appareil.style.setProperty('--ac', '#8a8a8a');
  $('#adresse').textContent = m.url;
  ecran.innerHTML = `<div class="haut"><h3 class="w">${m.titre}</h3></div>` + (type === 'agent' || besoin === 'ia' ? vueDialogue(m, besoin) : VUES[besoin](m));
  const blocs = $$('.w', ecran), pas = calme.matches ? 0 : 90, a = (f, t) => suite.push(setTimeout(f, t));
  etapes.forEach(e => e.classList.remove('fait')); etapes[0].classList.add('fait');
  blocs.forEach((b, i) => a(() => { b.classList.add('on', 'pose'); }, 6 * pas + i * pas));
  const fin = (6 + blocs.length) * pas;
  a(() => etapes[1].classList.add('fait'), 6 * pas);
  a(() => { etapes[2].classList.add('fait'); appareil.style.setProperty('--ac', m.c); }, fin + 3 * pas);
  a(() => etapes[3].classList.add('fait'), fin + 7 * pas);
}
ecran.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const { metier: m } = choix();
  if (b.dataset.choix) { $$(`[data-choix=${b.dataset.choix}]`, ecran).forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
  const v = k => $(`[data-choix=${k}][aria-pressed=true]`, ecran).dataset.v;
  const plein = $('.plein', ecran);
  switch (b.dataset.act) {
    case 'reserver': ecran.innerHTML = `<h3>${m.titre}</h3><div class="billet arrive w on">C’est réservé<b>${v('chose')}</b>aujourd’hui à ${v('heure')}</div><button type="button" class="w on plein" data-act="refaire">Nouvelle réservation</button>`; break;
    case 'ajouter': { b.setAttribute('aria-pressed', 'true'); const t = (+plein.dataset.t || 0) + +b.dataset.prix; plein.dataset.t = t; plein.textContent = `Payer ${t} €`; plein.classList.remove('pose'); void plein.offsetWidth; plein.classList.add('pose'); break; }
    case 'payer': if (+b.dataset.t) ecran.innerHTML = `<h3>${m.titre}</h3><div class="billet arrive w on">Commande payée<b>${b.dataset.t} €</b>prête demain</div><button type="button" class="w on plein" data-act="refaire">Nouvelle commande</button>`; break;
    case 'relancer': if (b.getAttribute('aria-pressed') === 'true') break; b.setAttribute('aria-pressed', 'true'); $('span', b).textContent = 'Envoyé'; { const r = --plein.dataset.reste; plein.textContent = r ? `${r} client${r > 1 ? 's' : ''} à relancer` : 'Tous relancés'; } break;
    case 'demander': {
      const suite2 = DIALOGUES[choix().besoin](m), n = +b.dataset.n; b.disabled = true;
      b.insertAdjacentHTML('beforebegin', `<div class="bulle moi w on arrive">${suite2[n][0]}</div>`);
      setTimeout(() => {
        if (!b.isConnected) return;
        b.insertAdjacentHTML('beforebegin', `<div class="bulle w on arrive">${suite2[n][1]}</div>`);
        if (suite2[n + 1]) { b.dataset.n = n + 1; b.textContent = suite2[n + 1][0]; b.disabled = false; }
        else { b.dataset.act = 'refaire'; b.textContent = 'Recommencer'; b.disabled = false; }
      }, calme.matches ? 0 : 650); break;
    }
    case 'refaire': construit(); break;
  }
});
Object.values(champs).forEach(c => c.addEventListener('change', construit));
$('#phrase').addEventListener('submit', e => e.preventDefault());

/* ---- I : ordre à la main, ressort réglable ---- */
const liste = $('#liste'), PAS = 68, dit = $('#dit-liste');
let taches = [['14:00', 'Appeler Claire'], ['09:30', 'Envoyer le devis'], ['16:15', 'Relire la maquette'], ['11:00', 'Livrer la version 2'], ['10:15', 'Point d’équipe']].map(([h, n]) => ({ h, n, y: new Ressort() }));
liste.innerHTML = taches.map(t => `<li><time>${t.h.replace(':', ' h ')}</time><span>${t.n}</span><button type="button" aria-label="Déplacer ${t.n}"><svg viewBox="0 0 20 14" aria-hidden="true"><path d="M1 2H19M1 7H19M1 12H19"/></svg></button></li>`).join('');
$$('li', liste).forEach((el, i) => { const t = taches[i]; t.el = el; t.base = i; });
let tenue = null;
function vieListe(dt) {
  let bouge = false;
  taches.forEach((t, i) => {
    t.y.cible = tenue?.t === t ? tenue.y : (i - t.base) * PAS; t.y.pas(dt);
    t.el.style.transform = `translateY(${t.y.x}px)`; if (!t.y.repos) bouge = true;
  });
  if (!bouge && !tenue) return false;
}
function place(t, n) { n = borne(n, 0, taches.length - 1); const i = taches.indexOf(t); if (n === i) return; taches.splice(i, 1); taches.splice(n, 0, t); dit.textContent = `${t.n}, position ${n + 1} sur ${taches.length}`; }
taches.forEach(t => {
  t.el.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' && !e.target.closest('button')) return;
    tenue = { t, sy: e.clientY - t.y.x, y: t.y.x }; t.el.setPointerCapture(e.pointerId); t.el.classList.add('prise'); anime(vieListe);
  });
  t.el.addEventListener('pointermove', e => { if (tenue?.t !== t) return; tenue.y = e.clientY - tenue.sy; place(t, Math.round(t.base + tenue.y / PAS)); });
  const fin = () => { if (tenue?.t === t) { tenue = null; t.el.classList.remove('prise'); anime(vieListe); } };
  t.el.addEventListener('pointerup', fin); t.el.addEventListener('pointercancel', fin);
  $('button', t.el).addEventListener('keydown', e => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (d) { e.preventDefault(); place(t, taches.indexOf(t) + d); anime(vieListe); } });
});
let trie = false;
$('#trier').addEventListener('click', e => {
  trie = !trie; taches.sort((a, b) => trie ? a.h.localeCompare(b.h) : a.base - b.base);
  e.target.textContent = trie ? 'Remettre l’ordre' : 'Trier par heure'; anime(vieListe);
});
const courbe = $('#courbe'), raideur = $('#raideur'), amorti = $('#amorti');
function trace() {
  const w = courbe.clientWidth, h = courbe.clientHeight; if (!w) return;
  const r = { x: 0, v: 0 }, { k, z } = reglage, c = 2 * z * Math.sqrt(k), n = 240, duree = 1.2; let d = '';
  for (let i = 0; i <= n; i++) {
    d += `${i ? 'L' : 'M'}${(i / n * w).toFixed(1)} ${(h - 6 - r.x * h * .58).toFixed(1)}`;
    for (let j = 0; j < 5; j++) { const q = duree / n / 5; r.v += (k * (1 - r.x) - c * r.v) * q; r.x += r.v * q; }
  }
  courbe.setAttribute('viewBox', `0 0 ${w} ${h}`);
  courbe.innerHTML = `<path d="M0 ${h - 6 - h * .58}H${w}" stroke="#fff" stroke-width="2" stroke-dasharray="2 8" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`;
}
function regle() {
  reglage.k = +raideur.value; reglage.z = +amorti.value;
  $('#o-raideur').textContent = raideur.value; $('#o-amorti').textContent = (+amorti.value).toFixed(2).replace('.', ',');
  $$('#presets button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.k === reglage.k && +b.dataset.z === reglage.z));
  trace();
}
raideur.addEventListener('input', regle); amorti.addEventListener('input', regle);
$('#presets').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; raideur.value = b.dataset.k; amorti.value = b.dataset.z; regle(); $('#trier').click(); });
$('#relancer').addEventListener('click', () => secoue(.35));

/* ---- A : un agent traite la boîte, et s'arrête avant ce qui engage ---- */
const MESSAGES = [
  { de: 'Claire', dit: 'Avez-vous une place jeudi ?', pas: [['Comprendre', 'Une réservation, jeudi'], ['Consulter l’agenda', 'Jeudi, 14 h est libre'], ['Réserver', 'Jeudi 14 h, au nom de Claire']], q: 'Réserver et répondre à Claire ?', rep: 'C’est réservé jeudi à 14 h. À bientôt !' },
  { de: 'Marc', dit: 'Je n’ai pas reçu ma facture.', pas: [['Comprendre', 'Une facture manquante'], ['Chercher la facture', 'Facture 204, 180 €'], ['Joindre le document', 'facture-204.pdf']], q: 'Envoyer sa facture à Marc ?', rep: 'Voici votre facture 204, en pièce jointe.' },
  { de: 'Zoé', dit: 'Remboursez ma commande.', pas: [['Comprendre', 'Un remboursement demandé'], ['Vérifier la commande', 'Livrée il y a 3 jours, 64 €'], ['Rembourser', 'De l’argent sort : accord requis']], q: 'Rembourser 64 € à Zoé ?', rep: 'Vos 64 € sont remboursés.', engage: true },
];
const boite = $('#boite'), pasAgent = $('#pas'), accord = $('#accord'), envois = $('#envois'), traiter = $('#traiter'), ditAgent = $('#dit-agent');
const attends = ms => new Promise(r => setTimeout(r, calme.matches ? 0 : ms));
let occupe = false, seul = false, repond = null;
boite.innerHTML = MESSAGES.map((m, i) => `<button type="button" data-i="${i}" aria-pressed="false"><b>${m.de}</b><span>${m.dit}</span></button>`).join('');
function majAgent() {
  const reste = MESSAGES.filter(m => !m.fini).length, env = MESSAGES.filter(m => m.fini === 'oui').length;
  $('#n-boite').textContent = reste ? `${reste} à traiter` : 'Vide'; $('#n-envoye').textContent = env || '';
  $$('button', boite).forEach((b, i) => { b.disabled = occupe || !!MESSAGES[i].fini; b.classList.toggle('fini', !!MESSAGES[i].fini); });
  traiter.disabled = occupe; traiter.textContent = reste ? 'Tout traiter' : 'Recommencer';
}
async function vole(de, vers) {
  if (calme.matches) return;
  const a = de.getBoundingClientRect(), b = vers.getBoundingClientRect(), v = document.createElement('i'); v.className = 'vol'; document.body.append(v);
  const pt = r => [r.left + r.width / 2 - 28, r.top + Math.min(r.height / 2, 120) - 20], [x, y] = pt(a), [X, Y] = pt(b);
  await v.animate([{ transform: `translate(${x}px,${y}px) scale(.6)` }, { transform: `translate(${(x + X) / 2}px,${Math.min(y, Y) - 50}px) rotate(8deg)`, offset: .5 }, { transform: `translate(${X}px,${Y}px) scale(.6)` }], { duration: 520, easing: 'cubic-bezier(.4,0,.3,1)' }).finished; v.remove();
}
async function traite(m) {
  const b = boite.children[MESSAGES.indexOf(m)]; b.setAttribute('aria-pressed', 'true'); pasAgent.innerHTML = '';
  await vole(b, pasAgent.parentElement);
  let ok = true;
  for (const [i, [nom, trouve]] of m.pas.entries()) {
    const li = document.createElement('li'); li.className = 'cours arrive'; li.innerHTML = `<b>${nom}</b><span>&nbsp;</span><i></i>`; pasAgent.append(li);
    await attends(620);
    const demande = i === m.pas.length - 1 && (!seul || m.engage);
    $('span', li).textContent = trouve; li.className = demande ? 'bloque' : '';
    if (demande) {
      $('#accord-q').textContent = m.q; accord.hidden = false; ditAgent.textContent = m.q;
      ok = await new Promise(r => repond = r); accord.hidden = true; li.className = ok ? '' : 'refuse';
      if (!ok) $('span', li).textContent = 'Refusé, rien n’est fait';
    } else await attends(260);
  }
  if (ok) await vole(pasAgent.parentElement, envois.parentElement);
  const d = document.createElement('div'); d.className = 'arrive' + (ok ? '' : ' refus'); d.innerHTML = `<b>${ok ? 'À ' + m.de : m.de + ', à reprendre vous-même'}</b>${ok ? m.rep : 'L’agent n’a rien envoyé.'}`; envois.append(d);
  m.fini = ok ? 'oui' : 'non'; b.setAttribute('aria-pressed', 'false'); ditAgent.textContent = ok ? `Réponse envoyée à ${m.de}` : `Demande de ${m.de} laissée de côté`;
}
async function lance(liste2) { if (occupe) return; occupe = true; majAgent(); for (const m of liste2) { await traite(m); majAgent(); await attends(350); } occupe = false; majAgent(); }
boite.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; suisAgent(); lance([MESSAGES[b.dataset.i]]); });
const suisAgent = () => { if (innerWidth <= 860) $('.cerveau').scrollIntoView({ behavior: calme.matches ? 'instant' : 'smooth', block: 'start' }); };
traiter.addEventListener('click', () => {
  if (MESSAGES.every(m => m.fini)) { MESSAGES.forEach(m => m.fini = ''); envois.innerHTML = pasAgent.innerHTML = ''; return majAgent(); }
  suisAgent(); lance(MESSAGES.filter(m => !m.fini));
});
$('#oui').addEventListener('click', () => repond?.(true)); $('#non').addEventListener('click', () => repond?.(false));
$('#autonomie').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; seul = !!b.dataset.seul; $$('#autonomie button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
majAgent();
const vuA = new IntersectionObserver(es => { if (es[0].isIntersecting) { vuA.disconnect(); if (!occupe && !MESSAGES[0].fini) lance([MESSAGES[0]]); } }, { threshold: .4 }); vuA.observe(boite);

/* ---- R : file d'attente hors ligne ---- */
const reseau = $('#reseau'), client = $('#cote-client'), serveur = $('#cote-serveur'), coupure = $('#coupure');
let enLigne = true, numero = 0, envoi = false; const commandes = [];
const ARTICLES = ['2 cafés', '1 formule midi', '3 croissants', '1 thé glacé', '2 salades'];
function majReseau() {
  const att = commandes.filter(c => !c.recu).length, rec = commandes.length - att;
  $('#n-attente').textContent = att ? `${att} en attente` : ''; $('#n-recu').textContent = `${rec} reçue${rec > 1 ? 's' : ''}`;
  coupure.setAttribute('aria-checked', enLigne); reseau.classList.toggle('coupe', !enLigne);
}
function rangee(ul, c, etat, cls) {
  const li = document.createElement('li'); li.innerHTML = `<span>${c.quoi}</span><small>${etat}</small>`; li.className = 'arrive ' + (cls || '');
  ul.prepend(li); while (ul.children.length > 4) ul.lastChild.remove(); return li;
}
function commande() { const c = { id: ++numero, quoi: ARTICLES[numero % ARTICLES.length] }; commandes.push(c); c.li = rangee(client, c, enLigne ? 'Envoi' : 'Gardée ici', 'attend'); majReseau(); vide(); }
async function vide() {
  if (envoi) return; envoi = true;
  for (let c; enLigne && (c = commandes.find(x => !x.recu));) {
    $('small', c.li).textContent = 'Envoi';
    const b = document.createElement('b'); $('#paquets').append(b);
    const h = $('.fil').clientHeight, w = $('.fil').clientWidth, vertical = innerWidth <= 860;
    const de = vertical ? `translate(${w / 2}px,${-h / 2}px)` : 'translate(0,0)', a = vertical ? `translate(${w / 2}px,${h / 2}px)` : `translate(${w}px,0)`;
    await b.animate([{ transform: de }, { transform: a }], { duration: calme.matches ? 1 : 520, easing: 'cubic-bezier(.5,0,.5,1)' }).finished; b.remove();
    if (!enLigne) { $('small', c.li).textContent = 'Gardée ici'; break; }
    c.recu = true; c.li.classList.remove('attend'); $('small', c.li).textContent = 'Reçue'; rangee(serveur, c, 'Nouvelle'); majReseau();
    if (!commandes.some(x => !x.recu)) $('#dit-reseau').textContent = 'Toutes les commandes sont reçues';
  }
  envoi = false;
}
function bascule(v) { enLigne = v; $('#dit-reseau').textContent = v ? 'Réseau rétabli' : 'Réseau coupé'; majReseau(); if (v) vide(); }
coupure.addEventListener('click', () => bascule(!enLigne)); $('#commander').addEventListener('click', commande);
addEventListener('offline', () => bascule(false)); addEventListener('online', () => bascule(true));

/* ---- S : cinq façons d'utiliser le même écran ---- */
const rdv = $('#rdv'), lecture = $('#lecture'); let minuteur = 0;
$('#profils').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  clearInterval(minuteur); $$('.vise', rdv).forEach(x => x.classList.remove('vise'));
  $$('#profils button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const p = b.dataset.p; rdv.className = 'carte rdv ' + p; lecture.textContent = '';
  if (p !== 'clavier' && p !== 'ecoute') return;
  const arrets = p === 'clavier' ? $$('.actions button', rdv) : $$('[data-lu]', rdv); let i = 0;
  const pas = () => { $$('.vise', rdv).forEach(x => x.classList.remove('vise')); const el = arrets[i++ % arrets.length]; el.classList.add('vise'); lecture.textContent = p === 'clavier' ? `Tab, puis Entrée : ${el.textContent}` : el.dataset.lu; };
  pas(); minuteur = setInterval(() => { if (p === 'ecoute' && i >= arrets.length) return clearInterval(minuteur); if (i >= arrets.length * 3) return clearInterval(minuteur); pas(); }, p === 'clavier' ? 1400 : 1900);
});
rdv.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  const conf = b.textContent === 'Confirmer' || b.textContent === 'Confirmé'; const q = $('.quand', rdv), un = $('.actions button', rdv);
  if (conf) { un.textContent = 'Confirmé'; $('#dit-rdv').textContent = 'Rendez-vous confirmé'; }
  else { const m = q.textContent.startsWith('Mardi'); q.textContent = m ? 'Jeudi 14 janvier, 10 h' : 'Mardi 12 janvier, 14 h 30'; q.dataset.lu = m ? 'Jeudi 14 janvier à 10 heures' : 'Mardi 12 janvier à 14 heures 30'; un.textContent = 'Confirmer'; $('#dit-rdv').textContent = q.textContent; }
});

/* ---- S : une fenêtre qui s'étire ---- */
const mini = $('#mini'), fenetre = $('#fenetre'), piste = $('#piste'), largeur = $('#largeur');
mini.innerHTML = `<div class="m-titre"><span>Aujourd’hui</span></div>
<div class="m-menu"><span>Agenda</span><span>Clients</span><span>Ventes</span></div>
<div class="m-liste">${[['9 h 30', 'Awa, coupe'], ['11 h', 'Jules, barbe'], ['14 h', 'Inès, couleur'], ['15 h', 'Marc, coupe'], ['17 h', 'Zoé, coupe']].map(r => `<div><b>${r[0]}</b><span>${r[1]}</span></div>`).join('')}</div>
<div class="m-detail"><span>9 h 30</span><b>Awa</b><span>Coupe, 45 min</span><em>Marquer arrivée</em></div>
<div class="m-semaine">${[['L', 40], ['M', 62], ['M', 48], ['J', 75], ['V', 92], ['S', 100]].map(j => `<div><i style="height:${j[1]}%"></i>${j[0]}</div>`).join('')}</div>`;
const lg = new Ressort(innerWidth < 600 ? 390 : 1160); largeur.value = lg.x;
function etire() {
  const W = lg.x, dispo = piste.clientWidth - 12, H = piste.clientHeight, e = Math.min(1, dispo / W);
  fenetre.style.cssText = `width:${W}px;height:${Math.min(H / e, 740)}px;transform:translate(${Math.max(0, (piste.clientWidth - W * e) / 2)}px,${(H - Math.min(H, 740 * e)) / 2}px) scale(${e})`;
  $('#o-largeur').textContent = Math.round(W) + ' px';
  const cls = W < 560 ? '' : W < 940 ? 'moyen' : 'large';
  if (mini.className !== cls) {
    const el = [...mini.children], av = el.map(x => x.getBoundingClientRect()); mini.className = cls;
    if (!calme.matches) el.forEach((x, i) => { const b = x.getBoundingClientRect(), a = av[i]; if (!b.width) return;
      const f = a.width ? `translate(${(a.left - b.left) / e}px,${(a.top - b.top) / e}px)` : 'scale(.85)';
      x.animate([{ transform: f }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,1.25,.5,1)' }); });
  }
  $$('#formats button').forEach(b => b.setAttribute('aria-pressed', Math.abs(+b.dataset.l - lg.cible) < 1));
}
const vieLargeur = dt => { lg.pas(dt); etire(); if (lg.repos) { lg.x = lg.cible; etire(); return false; } };
$('#formats').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; lg.cible = largeur.value = +b.dataset.l; anime(vieLargeur); });
largeur.addEventListener('input', () => { lg.cible = lg.x = +largeur.value; lg.v = 0; etire(); });
{
  const pg = $('#poignee'); let d = null;
  pg.addEventListener('pointerdown', e => { d = { x: e.clientX, w: lg.x }; pg.setPointerCapture(e.pointerId); });
  pg.addEventListener('pointermove', e => { if (!d) return; lg.cible = lg.x = borne(d.w + (e.clientX - d.x) * 2, 340, 1160); lg.v = 0; largeur.value = lg.x; etire(); });
  const f = () => d = null; pg.addEventListener('pointerup', f); pg.addEventListener('pointercancel', f);
}

/* ---- Mesures réelles ---- */
const aff = performance.getEntriesByName('first-contentful-paint')[0];
const montre = t => $('#m-aff').textContent = t < 1000 ? `${Math.round(t)} ms` : `${(t / 1000).toFixed(1).replace('.', ',')} s`;
if (aff) montre(aff.startTime); else new PerformanceObserver(l => { const e = l.getEntriesByName('first-contentful-paint')[0]; if (e) montre(e.startTime); }).observe({ type: 'paint', buffered: true });
const compteur = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; compteur.disconnect();
  let n = 0, d = 0; const f = t => { d ||= t; n++; if (t - d < 1000) requestAnimationFrame(f); else $('#m-ips').textContent = Math.round((n - 1) * 1000 / (t - d)); }; requestAnimationFrame(f); });
compteur.observe($('#mesures'));

$('#copier').addEventListener('click', async e => {
  const t = $('#brief').textContent, b = e.currentTarget;
  try { await navigator.clipboard.writeText(t); b.textContent = 'Message copié'; }
  catch { getSelection().selectAllChildren($('#brief')); b.textContent = 'Texte sélectionné'; }
  setTimeout(() => b.textContent = 'Copier ce message', 2000);
});

/* ---- Prise de rendez-vous : l'agenda ne se charge qu'à l'ouverture ---- */
const CALENDLY = 'https://calendly.com/naris-razafimahatratra/30min';
const agenda = $('#agenda');
function ouvreAgenda(e) {
  e.preventDefault();
  const q = new URLSearchParams({ embed_type: 'Inline', embed_domain: location.hostname, hide_event_type_details: '1', a1: $('#brief').textContent });
  const f = document.createElement('iframe');
  f.title = 'Choisir un créneau avec Naris';
  f.src = `${CALENDLY}?${q}`;
  $('#cadre').replaceChildren(f);
  agenda.showModal();
  suis('contact_ouvert', { depuis: e.currentTarget.id === 'creneau' ? 'bas de page' : 'haut de page' });
}
if (CALENDLY) {
  $$('[data-rdv]').forEach(b => b.addEventListener('click', ouvreAgenda));
  $('#creneau').hidden = false;
  $('#copier').classList.add('clair');
}
$('#fermer').addEventListener('click', () => agenda.close());
agenda.addEventListener('click', e => { if (e.target === agenda) agenda.close(); });

/* ---- Ce que la mesure retient : l'arrivée, chaque démo essayée (une fois), les contacts, le départ ---- */
suis('$pageview');
$$('.bande').forEach(b => {
  const gestes = ['pointerdown', 'keydown', 'change'];
  const essaie = e => {
    if (e.key === 'Tab' || !e.target.closest('button, select, input')) return;
    gestes.forEach(t => b.removeEventListener(t, essaie));
    suis('demo_essayee', { demo: $('h2', b).textContent });
  };
  gestes.forEach(t => b.addEventListener(t, essaie));
});
$$('#suite a, #contact a:not([data-rdv])').forEach(a => a.addEventListener('click', () => suis('lien_ouvert', { lien: a.textContent })));
$('#copier').addEventListener('click', () => suis('message_copie'));
addEventListener('message', e => { if (e.origin === 'https://calendly.com' && e.data?.event === 'calendly.event_scheduled') suis('rendez_vous_pris'); });
addEventListener('pagehide', () => suis('$pageleave'));

/* ---- Départ ---- */
construit(); regle(); commande(); commande(); majReseau(); etire(); mesure();
const taille = new ResizeObserver(() => { mesure(); trace(); etire(); }); taille.observe(document.body);
document.fonts?.ready.then(mesure);
if (!calme.matches && scrollY < 40) { lettres.forEach((l, i) => { l.y.x = -120 - i * 90; l.r.x = (i % 2 ? -1 : 1) * 14; }); anime(vieLettres); }
const vuN = new IntersectionObserver(es => { if (es[0].isIntersecting) { vuN.disconnect(); construit(); } }, { threshold: .5 }); vuN.observe($('#atelier'));
}
