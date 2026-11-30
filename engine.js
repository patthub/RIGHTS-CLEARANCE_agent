// Deterministic rules engine (PoC). No LLM: every status comes from an explicit, versioned rule.
// ponytail: rules hand-written for 5 jurisdictions; replace with a DSL/Catala layer validated by WP1 lawyers.

export const RULES_VERSION = '0.1-demo (unverified by legal experts)';

const EURLEX = {
  term: 'https://eur-lex.europa.eu/eli/dir/2006/116/oj',
  dsm: 'https://eur-lex.europa.eu/eli/dir/2019/790/oj',
  orphan: 'https://eur-lex.europa.eu/eli/dir/2012/28/oj',
  infosoc: 'https://eur-lex.europa.eu/eli/dir/2001/29/oj',
  aiact: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj',
};

export const JURISDICTIONS = {
  PL: { name: 'Poland', pma: 'Art. 36(1) & 39 Copyright Act 1994', anon: 'Art. 36(2) Copyright Act 1994', cmo: 'ZAiKS / ZPAP (visual arts)',
        moral: 'Moral rights are perpetual (Art. 16, 78): attribution and integrity must be respected after PD.',
        image: 'Image of identifiable persons: consent rules of Art. 81 may apply to photographs.' },
  DE: { name: 'Germany', pma: '§ 64, § 69 UrhG', anon: '§ 66 UrhG', cmo: 'VG Bild-Kunst / VG Wort',
        moral: 'Moral rights expire together with economic rights (§ 64 UrhG).',
        image: 'Image rights of depicted persons: §§ 22–23 KUG.' },
  NL: { name: 'Netherlands', pma: 'Art. 37 Auteurswet', anon: 'Art. 38 Auteurswet', cmo: 'Pictoright / Lira',
        moral: 'Some moral rights may be exercised after death if designated by the author (Art. 25 Auteurswet).',
        image: 'Portrait right: Art. 19–21 Auteurswet.' },
  HU: { name: 'Hungary', pma: '§ 31(1) Szjt.', anon: '§ 31(4) Szjt.', cmo: 'HUNGART',
        moral: 'Moral rights protection continues after death (enforced by heirs / CMO).',
        image: 'Personality rights in the Civil Code (Ptk. 2:48) for depicted persons.' },
  PT: { name: 'Portugal', pma: 'Art. 31 CDADC', anon: 'Art. 33 CDADC', cmo: 'SPA',
        moral: 'Moral rights are perpetual (Art. 56 CDADC).',
        image: 'Right to one’s image: Art. 79 Civil Code.' },
};

export const PURPOSES = {
  online: { label: 'Open online publication', icon: 'library' },
  commercial: { label: 'Commercial creative reuse', icon: 'wand-sparkles' },
  ai: { label: 'Commercial AI training', icon: 'sparkles' },
  preservation: { label: 'Digitisation for preservation', icon: 'archive' },
  exhibition: { label: 'Exhibition catalogue', icon: 'frame' },
  education: { label: 'Digital teaching', icon: 'graduation-cap' },
};

// ---------- probabilistic estimate of an unknown death year (research proposal, illustrative) ----------
const phi = (x) => 0.5 * (1 + erf(x / Math.SQRT2));
function erf(x) { // Abramowitz–Stegun 7.1.26, |err| < 1.5e-7
  const s = Math.sign(x); x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}
// P(death year <= maxDeath | author alive in aliveYear). Lifespan ~ N(68, 14); without birth year, birth ~ created − 38 ± 12.
// ponytail: naive normal life table; upgrade to period/cohort life tables per country + conformal calibration.
export function probDiedBy(author, aliveYear, maxDeath) {
  let mu, sd;
  if (author.born) { mu = author.born + 68; sd = 14; }
  else if (aliveYear) { mu = aliveYear - 38 + 68; sd = Math.hypot(14, 12); }
  else return null;
  const lo = aliveYear ?? author.born;
  const a = phi((maxDeath + 0.5 - mu) / sd), b = phi((lo - 0.5 - mu) / sd);
  return Math.max(0, Math.min(1, (a - b) / (1 - b)));
}

export const ABSTAIN_THRESHOLD = 0.95;

// ---------- component-level rules ----------
export function assessComponent(c, juris, asOf) {
  const J = JURISDICTIONS[juris];
  const trace = [];
  const gaps = [];
  const pubYear = c.published ?? null;

  if (c.reproductionOfPD) {
    trace.push({ rule: 'EU-DSM-14', text: 'Faithful reproduction of a public-domain work of visual art: no copyright or related right arises.', ref: EURLEX.dsm });
    return { status: 'pd', pdFrom: null, trace, gaps, basis: 'Art. 14 DSM Directive' };
  }

  if (juris === 'PL' && c.kind === 'photo' && pubYear && pubYear < 1994 && c.reservation === false) {
    trace.push({ rule: 'PL-PHOTO-PRE1994', text: `Photograph published in ${pubYear} without a copyright reservation: under the 1926/1952 Acts such photographs were not protected and the 1994 Act did not revive protection.`, ref: 'https://eli.gov.pl/eli/DU/2024/1254/ogl/pol/pdf' });
    gaps.push({ kind: 'legal', text: 'Pre-1994 photo rule needs confirmation by the PL legal team.' });
    return { status: 'likely_pd', pdFrom: null, prob: null, trace, gaps, basis: 'PL transitional rule (to verify)' };
  }

  const authors = c.authors || [];
  if (!authors.length || authors.every(a => a.anonymous)) {
    if (pubYear) {
      const pdFrom = pubYear + 71;
      trace.push({ rule: `${juris}-ANON`, text: `Anonymous work: 70 years from first lawful publication (${pubYear}), counted from 1 January of the following year → public domain from 1 Jan ${pdFrom}. (${J.anon})`, ref: EURLEX.term });
      trace.push({ rule: 'EU-TERM-1(3)', text: 'If the author’s identity is later revealed, the term is recalculated from the author’s death.', ref: EURLEX.term });
      gaps.push({ kind: 'search', text: 'Confirm anonymity by diligent search.' });
      return { status: asOf >= pdFrom ? 'pd' : 'protected', pdFrom, trace, gaps, basis: J.anon };
    }
    trace.push({ rule: `${juris}-ANON`, text: 'Anonymous and no publication date: term cannot be calculated.', ref: EURLEX.term });
    gaps.push({ kind: 'fact', text: 'Date of first publication is missing.' });
    return { status: 'unknown', pdFrom: null, trace, gaps, basis: J.anon };
  }

  // identified author(s): joint authorship → term runs from death of the last surviving author
  const known = authors.filter(a => a.died);
  const unknown = authors.filter(a => !a.died && !a.anonymous);
  if (authors.length > 1) trace.push({ rule: 'EU-TERM-1(2)', text: 'Several authors: term runs from the death of the last surviving author.', ref: EURLEX.term });

  if (!unknown.length) {
    const last = known.reduce((m, a) => a.died > m.died ? a : m);
    const pdFrom = last.died + 71;
    trace.push({ rule: `${juris}-PMA70`, text: `${last.name} died in ${last.died}: 70 years post mortem auctoris, counted from 1 January of the following year → public domain from 1 Jan ${pdFrom}. (${J.pma})`, ref: EURLEX.term });
    return { status: asOf >= pdFrom ? 'pd' : 'protected', pdFrom, trace, gaps, basis: J.pma };
  }

  // missing death date(s): probabilistic estimate, then abstain unless above threshold
  const alive = c.created ?? pubYear;
  let p = 1;
  for (const a of unknown) {
    const pa = probDiedBy(a, alive, asOf - 71);
    gaps.push({ kind: 'fact', text: `Death date of ${a.name} unknown. Check VIAF, Wikidata or the national authority file.`, author: a.name });
    if (pa == null) { p = null; break; }
    p *= pa;
    trace.push({ rule: 'EST-LIFESPAN', text: `${a.name}: death year unknown (born ${a.born ?? '?'}, alive in ${alive ?? '?'}). Estimated P(died by ${asOf - 71}) = ${pa.toFixed(2)}.`, ref: null });
  }
  for (const a of known) trace.push({ rule: 'FACT', text: `${a.name} died in ${a.died} (known co-author).`, ref: null });
  const knownMax = known.length ? Math.max(...known.map(a => a.died)) : -Infinity;
  if (knownMax + 71 > asOf) {
    const pdFrom = knownMax + 71;
    trace.push({ rule: `${juris}-PMA70`, text: `A known co-author died in ${knownMax}: protected at least until end of ${pdFrom - 1}.`, ref: EURLEX.term });
    return { status: 'protected', pdFrom: null, minPdFrom: pdFrom, trace, gaps, basis: J.pma };
  }
  if (p != null && p >= ABSTAIN_THRESHOLD) {
    trace.push({ rule: 'ABSTAIN', text: `P(public domain) = ${p.toFixed(2)} ≥ ${ABSTAIN_THRESHOLD}: “likely public domain”, human confirmation required.`, ref: null });
    return { status: 'likely_pd', pdFrom: null, prob: p, trace, gaps, basis: 'Probabilistic estimate' };
  }
  trace.push({ rule: 'ABSTAIN', text: p == null ? 'Not enough data to estimate: system abstains.' : `P(public domain) = ${p.toFixed(2)} < ${ABSTAIN_THRESHOLD}: system abstains instead of guessing.`, ref: null });
  return { status: 'unknown', pdFrom: null, prob: p, trace, gaps, basis: 'Not enough data' };
}

// ---------- object-level aggregation ----------
const ORDER = ['protected', 'unknown', 'likely_pd', 'pd'];
export const STATUS = {
  pd: { label: 'Public domain', tone: 'ok' },
  likely_pd: { label: 'Likely public domain', tone: 'info' },
  unknown: { label: 'Undetermined', tone: 'warn' },
  protected: { label: 'In copyright', tone: 'bad' },
};
export const STATEMENTS = {
  PDM: { label: 'Public Domain Mark 1.0', uri: 'http://creativecommons.org/publicdomain/mark/1.0/' },
  InC: { label: 'In Copyright (InC)', uri: 'http://rightsstatements.org/vocab/InC/1.0/' },
  'InC-OW-EU': { label: 'In Copyright – EU Orphan Work', uri: 'http://rightsstatements.org/vocab/InC-OW-EU/1.0/' },
  UND: { label: 'Copyright Undetermined (UND)', uri: 'http://rightsstatements.org/vocab/UND/1.0/' },
  'CC BY-NC': { label: 'CC BY-NC 4.0', uri: 'https://creativecommons.org/licenses/by-nc/4.0/' },
  'CC BY': { label: 'CC BY 4.0', uri: 'https://creativecommons.org/licenses/by/4.0/' },
};

export function assess(obj, asOf) {
  const comps = obj.components.map(c => ({ ...c, result: assessComponent(c, obj.jurisdiction, asOf) }));
  const status = ORDER.find(s => comps.some(c => c.result.status === s));
  const statement = status === 'pd' ? 'PDM' : status === 'protected' ? (obj.orphanRegistered ? 'InC-OW-EU' : 'InC') : 'UND';
  const pdDates = comps.map(c => c.result.pdFrom ?? c.result.minPdFrom).filter(Boolean);
  const objectPdFrom = status === 'protected' && comps.every(c => ['pd', 'protected'].includes(c.result.status)) ? Math.max(...pdDates) : null;
  const mismatch = obj.existingStatement && obj.existingStatement !== statement ? statementIssue(obj.existingStatement, status) : null;
  return {
    status, statement, objectPdFrom, mismatch, comps,
    gaps: comps.flatMap(c => c.result.gaps.map(g => ({ ...g, component: c.label }))),
    purpose: purposeAssessment(obj, status, comps),
    contracts: CONTRACTS[obj.agreements] ?? CONTRACTS.unknown,
    exceptions: exceptionMap(obj.purpose, status),
    actions: nextActions(obj, status, comps, mismatch),
    residual: status === 'pd' || status === 'likely_pd' ? residualIssues(obj, comps) : [],
    rulesVersion: RULES_VERSION, asOf,
  };
}

function statementIssue(existing, status) {
  if (existing.startsWith('CC') && status === 'pd') return 'CC licence on a public-domain work. There is nothing to license (the most common error in the Kennisland 2018–2019 audits).';
  if (existing.startsWith('CC') && status !== 'pd') return 'A CC licence needs the licensor to own the rights. Check that the institution does.';
  if (existing === 'InC' && status === 'pd') return 'Marked In Copyright, but the rules say public domain.';
  if (existing === 'PDM' && status !== 'pd') return 'Marked public domain, but the rules do not confirm it.';
  return 'Differs from the suggested statement.';
}

// Agreements (donation, deposit, licence) are a separate dimension: they can restrict use regardless of copyright.
export const CONTRACTS = {
  unknown: { tone: 'neutral', label: 'Not established', text: 'Donation, deposit and licence agreements have not been checked.' },
  none: { tone: 'ok', label: 'None known', text: 'No agreement restricts this use.' },
  restrictive: { tone: 'bad', label: 'Restrictions apply', text: 'An agreement restricts this use regardless of copyright. Check its terms.' },
};

// ---------- purpose of use ----------
function purposeAssessment(obj, status, comps) {
  const J = JURISDICTIONS[obj.jurisdiction];
  const p = obj.purpose;
  if (status === 'pd') return { verdict: 'allowed', text: 'No copyright restriction applies.', basis: [] };
  if (status === 'likely_pd') return { verdict: 'risk', text: 'Confirm the status first and record who decided.', basis: [] };
  const orphanEligible = ['book', 'periodical', 'film'].includes(obj.type);
  const map = {
    preservation: { verdict: 'allowed', text: 'Allowed under the mandatory preservation exception for works permanently in the collection.', basis: [['Art. 6 DSM Directive', EURLEX.dsm]] },
    tdm: { verdict: 'allowed', text: 'Allowed for research organisations and heritage institutions with lawful access.', basis: [['Art. 3 DSM Directive', EURLEX.dsm]] },
    education: { verdict: 'conditional', text: 'Allowed in a secure network, for non-commercial teaching, with attribution. Some countries give priority to available licences.', basis: [['Art. 5 DSM Directive', EURLEX.dsm]] },
    exhibition: { verdict: 'conditional', text: 'The exhibition exception is optional and differs by country (see EU exceptions).', basis: [['Art. 5(3)(j) InfoSoc', EURLEX.infosoc]] },
    ai: { verdict: 'conditional', text: 'Allowed unless the rightholder has opted out. Providers of general-purpose AI models also have transparency duties.', basis: [['Art. 4 DSM Directive', EURLEX.dsm], ['Art. 53 AI Act', EURLEX.aiact]] },
    online: { verdict: 'licence', text: `No exception covers this use. Options are a licence, the out-of-commerce regime${orphanEligible ? ' or the orphan works exception' : ''}.`, basis: [['Art. 8–11 DSM Directive', EURLEX.dsm], ...(orphanEligible ? [['Directive 2012/28/EU', EURLEX.orphan]] : [])] },
    commercial: { verdict: 'licence', text: `A licence from the rightholders or ${J.cmo} is needed.`, basis: [] },
  };
  if (p === 'ai' && obj.tdmReservation === 'reserved') map.ai = { verdict: 'licence', text: 'The rightholder has reserved text and data mining rights. A licence is needed.', basis: [['Art. 4(3) DSM Directive', EURLEX.dsm]] };
  if (p === 'ai' && obj.tdmReservation === 'none') map.ai = { verdict: 'allowed', text: 'No rights reservation was found and access is lawful, so Art. 4 DSM permits mining. Providers of general-purpose AI models still have transparency duties.', basis: [['Art. 4 DSM Directive', EURLEX.dsm], ['Art. 53 AI Act', EURLEX.aiact]] };
  if (p === 'ai' && !obj.tdmReservation) map.ai.text += ' No check for a rights reservation has been recorded.';
  const r = map[p];
  if (status === 'unknown') return { ...r, verdict: r.verdict === 'allowed' ? 'allowed' : 'risk', text: (r.verdict === 'allowed' ? r.text + ' This holds whatever the status turns out to be.' : 'Until the status is resolved, assume protection. ' + r.text) };
  return r;
}

// ---------- exceptions map (EU27 tiles) ----------
export const EU = ['PT','ES','FR','BE','NL','LU','IE','DE','DK','AT','IT','MT','SI','HR','CZ','SK','PL','HU','RO','BG','GR','CY','SE','FI','EE','LV','LT'];
// ponytail: illustrative values for the 5 modelled countries only; WP1 would load these from the reCreating Europe / copyrightflexibilities.eu dataset.
const EXHIBITION = { PL: 'conditional', DE: 'yes', NL: 'yes', HU: 'conditional', PT: 'yes' };
const MANDATORY = { preservation: 'yes', tdm: 'yes', education: 'conditional', ai: 'conditional', online: 'no', commercial: 'no' };

export function exceptionMap(purpose, status) {
  return Object.fromEntries(EU.map(cc => {
    if (status === 'pd') return [cc, 'pd'];
    if (purpose === 'exhibition') return [cc, EXHIBITION[cc] ?? 'nodata'];
    return [cc, MANDATORY[purpose]];
  }));
}

// ---------- next actions & residual issues ----------
function nextActions(obj, status, comps, mismatch) {
  const J = JURISDICTIONS[obj.jurisdiction];
  const out = [];
  for (const c of comps) for (const g of c.result.gaps) {
    if (g.kind === 'fact') out.push({ pr: 'high', text: g.text, who: 'Cataloguer', tool: 'Wikidata / VIAF lookup' });
    if (g.kind === 'search') out.push({ pr: 'medium', text: `${c.label}: ${g.text} Check the EUIPO orphan works database.`, who: 'Rights officer', tool: 'https://euipo.europa.eu/orphanworks/' });
    if (g.kind === 'legal') out.push({ pr: 'high', text: g.text, who: 'Legal expert', tool: null });
  }
  if (status === 'protected') {
    if (['online', 'commercial'].includes(obj.purpose)) out.push({ pr: 'high', text: `Find rightholders (heirs, publisher) or ask ${J.cmo} for a licence.`, who: 'Rights officer', tool: null });
    if (obj.purpose === 'online') out.push({ pr: 'medium', text: 'Check out-of-commerce status; register on the EUIPO portal 6 months before use.', who: 'Rights officer', tool: 'https://euipo.europa.eu/out-of-commerce/' });
    const next = comps.filter(c => c.result.pdFrom).map(c => c.result.pdFrom);
    if (next.length) out.push({ pr: 'low', text: `Re-assess in ${Math.min(...next)}, when the first component becomes free.`, who: 'System', tool: null });
  }
  if (obj.purpose === 'ai' && status !== 'pd' && !obj.tdmReservation) out.push({ pr: 'high', text: 'Check for a machine-readable TDM rights reservation (site terms, metadata, robots.txt) and record lawful access.', who: 'Data team', tool: null });
  if (!obj.agreements && ['online', 'commercial', 'ai'].includes(obj.purpose)) out.push({ pr: 'medium', text: 'Check donation, deposit and licence agreements for this object.', who: 'Registrar', tool: null });
  if (obj.agreements === 'restrictive') out.push({ pr: 'high', text: 'An agreement restricts use. Get the terms checked before any reuse.', who: 'Legal expert', tool: null });
  if (status === 'likely_pd') out.push({ pr: 'high', text: 'Confirm status before publication; record reviewer and date.', who: 'Rights officer', tool: null });
  if (mismatch) out.push({ pr: 'high', text: `Fix the rights statement in the collection system and Europeana (now ${obj.existingStatement}).`, who: 'Cataloguer', tool: null });
  return out;
}

function residualIssues(obj, comps) {
  const J = JURISDICTIONS[obj.jurisdiction];
  const r = [{ title: 'Moral rights', text: J.moral }];
  if (comps.some(c => c.kind === 'photo' && !c.reproductionOfPD) || obj.type === 'photo') r.push({ title: 'People shown', text: J.image });
  if (comps.some(c => c.reproductionOfPD)) r.push({ title: 'Reproductions', text: 'Art. 14 DSM: no copyright in a faithful reproduction. Contract terms may still apply.' });
  return r;
}

// ---------- Rights Clearance Assessment Record (RCAR) ----------
// Separates evidence, legal assessment and authorisation (the record never grants permission).
export function rcar(obj, A, review = obj.review) {
  let n = 0;
  return {
    rcarVersion: '0.1',
    id: obj.id,
    created: new Date().toISOString(),
    object: { identifier: obj.identifier || null, title: obj.title, type: obj.type, year: obj.year || null, institution: obj.institution || null, existingStatement: obj.existingStatement || null },
    intendedUse: { purpose: obj.purpose, jurisdiction: obj.jurisdiction, assessedAsOf: A.asOf },
    evidence: obj.components.flatMap(c => c.authors.map(a => ({
      id: `E-${String(++n).padStart(2, '0')}`, component: c.label,
      fact: { author: a.anonymous ? null : a.name || null, anonymous: !!a.anonymous, born: a.born ?? null, died: a.died ?? null, published: c.published ?? null, created: c.created ?? null },
      source: a.source || 'example record', verified: !!a.source,
    }))),
    rules: { version: A.rulesVersion, applied: A.comps.flatMap(c => c.result.trace.map(t => ({ component: c.label, rule: t.rule, source: t.ref }))) },
    assessment: {
      status: A.status,
      components: A.comps.map(c => ({ component: c.label, status: c.result.status, publicDomainFrom: c.result.pdFrom ?? null, probability: c.result.prob ?? null, basis: c.result.basis })),
      suggestedStatement: STATEMENTS[A.statement],
      existingStatementIssue: A.mismatch,
      use: { verdict: A.purpose.verdict, text: A.purpose.text, basis: A.purpose.basis.map(([label, uri]) => ({ label, uri })) },
      agreements: A.contracts.label,
    },
    uncertainties: A.gaps.map(g => ({ component: g.component, kind: g.kind, text: g.text })),
    actions: A.actions.map(a => ({ priority: a.pr, text: a.text, owner: a.who })),
    review: review ? { status: review.decision, by: review.who, at: review.t?.toISOString?.() ?? review.t } : { status: 'awaiting review' },
    authorisation: 'none: this record documents an assessment and does not grant permission to use the object',
  };
}
