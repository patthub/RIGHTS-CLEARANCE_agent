import { assess, rcar, JURISDICTIONS, PURPOSES, STATUS, STATEMENTS, EU, RULES_VERSION } from './engine.js';
import { EXAMPLES, COLLECTION_CSV } from './examples.js';

const records = structuredClone(EXAMPLES).map(r => ({ ...r, history: [{ t: new Date(), text: 'Record opened' }] }));
const [hRec, hTab] = location.hash.slice(1).split('/');
let cur = records.find(r => r.id === hRec) || records[0], tab = hTab || 'assessment', asOf = new Date().getFullYear(), editing = false;
let mode = hRec === 'collection' ? 'collection' : 'record';
const batch = { csv: COLLECTION_CSV, purpose: 'online', jurisdiction: 'PL', filter: null };
const open = new Set(); // expanded dimensions
const wd = {}; // Wikidata candidates per author name

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = n => `<i data-lucide="${n}"></i>`;
const $ = s => document.querySelector(s);
const log = text => cur.history.unshift({ t: new Date(), text });
const TYPE_ICON = { book: 'book-open', painting: 'frame', photo: 'camera', print: 'stamp', periodical: 'newspaper', sculpture: 'landmark', film: 'film', other: 'package' };
const TONE = { pd: 'ok', likely_pd: 'info', unknown: 'warn', protected: 'bad' };
const CHIP = { ok: 'success', info: 'info', warn: 'warning', bad: 'danger', neutral: '' };
const CHIP_ICON = { ok: 'circle-check', info: 'info', warn: 'circle-alert', bad: 'copyright', neutral: 'circle-dashed' };
const status = (tone, text) => `<span class="status ${CHIP[tone]}">${ic(CHIP_ICON[tone])}${esc(text)}</span>`;
const ext = (u, l) => `<a href="${u}" target="_blank" rel="noopener">${l}</a>`;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const country = () => JURISDICTIONS[cur.jurisdiction].name;
const compIcon = c => c.reproductionOfPD ? 'scan' : c.kind === 'photo' ? 'camera' : /illustr|plate|cover|art/i.test(c.label) ? 'image' : /transl/i.test(c.label) ? 'languages' : /paint|woodcut/i.test(c.label) ? 'frame' : 'file-text';

const BANNER = { pd: 'Public domain', likely_pd: 'Likely public domain · confirmation needed', unknown: 'Further assessment required', protected: 'Protected by copyright' };
const BANNER_ICON = { pd: 'circle-check', likely_pd: 'info', unknown: 'triangle-alert', protected: 'copyright' };

function verdictText(A) {
  if (A.status === 'pd') return `All components are in the public domain in ${country()}. ${PURPOSES[cur.purpose].label} needs no licence; residual issues are listed below.`;
  if (A.status === 'protected') {
    const p = A.comps.filter(c => c.result.status === 'protected').map(c => c.label);
    return `Protected: ${p.join(', ')}.${A.objectPdFrom ? ` The whole object stays protected in ${country()} until the end of ${A.objectPdFrom - 1}.` : ''} ${A.purpose.text}`;
  }
  if (A.status === 'likely_pd') {
    const c = A.comps.find(c => c.result.status === 'likely_pd');
    return c.result.prob != null ? `Estimated probability of public domain: ${c.result.prob.toFixed(2)}. A rights officer has to confirm before publication.` : `${c.result.basis}. A rights officer has to confirm before publication.`;
  }
  const who = A.gaps.filter(g => g.author).map(g => g.author);
  const free = A.comps.filter(c => c.result.status === 'pd').map(c => c.label);
  return (free.length ? `${list(free)} ${free.length > 1 ? 'are' : 'is'} in the public domain. ` : '') + (who.length ? `The ${who.length > 1 ? 'death dates' : 'death date'} of ${list(who)} ${who.length > 1 ? 'are' : 'is'} unknown, so the term of protection cannot be calculated. Publishing the complete object requires further review.` : 'Key facts are missing, so the term of protection cannot be calculated.');
}

function compStatus(c) {
  const r = c.result;
  if (r.status === 'pd') return status('ok', c.reproductionOfPD ? 'Not protected' : 'Public domain');
  if (r.status === 'likely_pd') return status('info', 'Likely public domain');
  if (r.status === 'protected') return status('bad', r.pdFrom ? `Protected until ${r.pdFrom - 1}` : 'Protected');
  return status('warn', 'Undetermined');
}

function render() {
  if (mode === 'collection') return renderCollection();
  if (!TABS[tab]) tab = 'assessment';
  history.replaceState(null, '', `#${cur.id}/${tab}`);
  const A = assess(cur, asOf), tone = TONE[A.status];
  const nAuthors = A.comps.reduce((n, c) => n + c.authors.length, 0);
  const tabs = [['assessment', 'shield-check', 'Rights assessment'], ['evidence', 'file-text', 'Evidence', nAuthors], ['actions', 'list-checks', 'Next actions', A.actions.length],
    ['map', 'map', 'EU exceptions'], ['validation', 'user-check', 'Validation'], ['history', 'history', 'History']];
  $('#main').innerHTML = `
    <div class="breadcrumb">${ic('layers')}<span>Rights assessment</span>${ic('chevron-right')}<span>Object record</span>${ic('chevron-right')}${recordPicker()}</div>
    <div class="page-heading"><div>
        <div class="eyebrow">Rights clearance · Assessment record</div>
        <h1>${esc(cur.title)}</h1>
        <p class="subtitle">${esc([cur.typeLabel, cur.year, cur.institution].filter(Boolean).join(' · '))}</p></div>
      <div class="heading-actions"><button class="btn" id="new">${ic('plus')}New object</button><button class="btn" id="copy">${ic('copy')}Copy record</button><button class="btn primary" id="export">${ic('download')}Export RCAR</button></div></div>
    <div class="record-layout">
      ${objectPanel()}
      <div class="main-column">
        ${contextSection(cur)}
        <section class="assessment-banner tone-${tone}" aria-live="polite">${ic(BANNER_ICON[A.status])}<div><h2>${BANNER[A.status]}</h2><p>${esc(verdictText(A))}</p></div></section>
        <nav class="tabs" aria-label="Record sections">${tabs.map(([k, i, l, n]) => `<button class="tab ${k === tab ? 'on' : ''}" data-t="${k}">${ic(i)}${l}${n ? `<span class="tab-count">${n}</span>` : ''}</button>`).join('')}</nav>
        <section>${TABS[tab](A)}</section>
        <div class="record-footer"><span class="footer-left">${ic('clock')}Assessed: ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}<span>·</span>Rules ${RULES_VERSION.split(' ')[0]}</span><span class="footer-left">${ic('link')}Structured record · ${cur.id}</span></div>
      </div>
    </div>`;
  window.lucide?.createIcons();
}

function contextSection(st) {
  return `<section class="context-section">
    <div class="context-top"><h2 class="section-label">${ic('target')}Intended use</h2>
      <span class="jurisdiction">Jurisdiction <select id="juris" class="pill">${Object.entries(JURISDICTIONS).map(([k, v]) => `<option value="${k}" ${k === st.jurisdiction ? 'selected' : ''}>${k} · ${v.name}</option>`).join('')}</select></span></div>
    <div class="use-options">${Object.entries(PURPOSES).map(([k, p]) => `<button class="use ${k === st.purpose ? 'on' : ''}" data-p="${k}">${ic(p.icon)}<span>${p.label}</span>${k === st.purpose ? ic('circle-check') : ''}</button>`).join('')}</div>
    <div class="context-bottom">${ic('user')}Cultural heritage institution<span>·</span><span>Preliminary assessment</span><span>·</span><span>as of</span><input id="asof" class="pill" type="number" min="1900" max="2200" value="${asOf}" aria-label="Assess as of year"></div>
  </section>`;
}

const recordPicker = () => `<select id="rec" aria-label="Choose record"><option value="collection" ${mode === 'collection' ? 'selected' : ''}>Collection · bulk assessment</option>
  ${records.map(r => `<option value="${r.id}" ${mode === 'record' && r === cur ? 'selected' : ''}>${r.id} · ${esc(r.title.replace(/ \(.*\)$/, '').slice(0, 26))}</option>`).join('')}</select>`;

function objectPanel() {
  const fictional = /\(demo\)/.test(cur.title) || cur.custom;
  return `<aside>
    <section class="object-panel">
      <div class="object-image">${cur.image ? `<img src="${cur.image}" alt="Image of the object">` : ic(TYPE_ICON[cur.type] || 'package')}
        <label title="Upload an image (used for identification only, not by the rules)">${ic('upload')}<input type="file" accept="image/*" id="img" hidden></label></div>
      <div class="object-body">
        <div class="object-type">${ic(TYPE_ICON[cur.type] || 'package')}${esc(cur.typeLabel || cur.type)}</div>
        ${cur.custom ? `<h2><input class="field" data-f="title" value="${esc(cur.title)}" style="width:100%;font:inherit;border:1px solid var(--line);border-radius:6px;padding:2px 6px"></h2>` : `<h2>${esc(cur.title)}</h2>`}
        <p class="object-subtitle">${esc(cur.description)}</p>
        <dl class="metadata">
          <div class="meta-item"><dt>Publication year</dt><dd><input data-f="year" type="number" value="${esc(cur.year)}"></dd></div>
          <div class="meta-item"><dt>Source institution</dt><dd><textarea data-f="institution" rows="1">${esc(cur.institution)}</textarea></dd></div>
          <div class="meta-item"><dt>Object identifier</dt><dd class="code"><input data-f="identifier" value="${esc(cur.identifier)}"></dd></div>
          <div class="meta-item"><dt>Current rights statement</dt><dd><select data-f="existingStatement"><option value="">None</option>${Object.keys(STATEMENTS).map(s => `<option ${s === cur.existingStatement ? 'selected' : ''}>${s}</option>`).join('')}</select></dd></div>
          <div class="meta-item"><dt>Agreements</dt><dd><select data-f="agreements"><option value="">Not established</option><option value="none" ${cur.agreements === 'none' ? 'selected' : ''}>None known</option><option value="restrictive" ${cur.agreements === 'restrictive' ? 'selected' : ''}>Restrictions apply</option></select></dd></div>
          ${cur.purpose === 'ai' ? `<div class="meta-item"><dt>TDM rights reservation</dt><dd><select data-f="tdmReservation"><option value="">Not checked</option><option value="none" ${cur.tdmReservation === 'none' ? 'selected' : ''}>None found</option><option value="reserved" ${cur.tdmReservation === 'reserved' ? 'selected' : ''}>Reserved</option></select></dd></div>` : ''}
          <div class="meta-item"><dt>Assessment scope</dt><dd>Work and digital representation</dd></div>
        </dl>
        <div class="object-footer">${ic('info')}${fictional ? 'Fictional object · illustrative data' : 'Real work · dates to verify in authority files'}</div>
      </div>
    </section>
    <div class="side-note">${ic('shield-check')}<p>This record documents the assessment and its grounds. It does not grant permission to use the object.</p></div>
  </aside>`;
}

const TABS = {
  assessment: A => {
    const prot = A.comps.filter(c => c.result.status === 'protected').length;
    const dims = A.comps.map((c, i) => `<div class="dimension ${open.has(i) ? 'open' : ''}">
        <button data-dim="${i}"><span class="dimension-icon">${ic(compIcon(c))}</span>
          <span class="dimension-text"><span class="dimension-name">${esc(c.label)}</span><span class="dimension-desc">${esc(c.authors.map(a => a.anonymous ? 'Anonymous' : `${a.name || 'Unknown'} (${a.born ?? '?'}–${a.died ?? '?'})`).join(', '))} · ${esc(c.result.basis)}</span></span>
          ${compStatus(c)}<span class="chev">${ic('chevron-right')}</span></button>
        ${open.has(i) ? `<div class="dimension-detail"><ol>${c.result.trace.map(t => `<li><code>${t.rule}</code>${esc(t.text)} ${t.ref ? ext(t.ref, 'Source') : ''}</li>`).join('')}</ol></div>` : ''}
      </div>`).join('');
    const residual = A.residual.map(r => `<div class="dimension"><button tabindex="-1" style="cursor:default"><span class="dimension-icon">${ic('scale')}</span>
        <span class="dimension-text"><span class="dimension-name">${r.title}</span><span class="dimension-desc">${esc(r.text)}</span></span>${status('neutral', 'Check')}</button></div>`).join('');
    const gaps = [...A.gaps.map(g => g.author ? `Date of death: ${g.author}` : g.text), ...(cur.agreements ? [] : ['Donation, deposit and licence agreements'])].map(t => `<div class="gap-item"><span class="gap-dot"></span>${esc(t)}</div>`).join('') || '<p class="small-muted" style="margin:0">No missing facts.</p>';
    const pv = { allowed: ['ok', 'Allowed'], conditional: ['warn', 'Under conditions'], licence: ['bad', 'Licence required'], risk: ['warn', 'Risk-managed use'] }[A.purpose.verdict];
    return `
      <div class="content-heading"><h2>Rights dimensions</h2><span class="small-muted">${A.comps.length} component${A.comps.length > 1 ? 's' : ''} · ${prot ? `${prot} protected` : 'none protected'}</span></div>
      <div class="dimension-list">${dims}
        <div class="dimension"><button tabindex="-1" style="cursor:default"><span class="dimension-icon">${ic('file-signature')}</span>
          <span class="dimension-text"><span class="dimension-name">Contractual restrictions</span><span class="dimension-desc">${esc(A.contracts.text)}</span></span>${status(A.contracts.tone, A.contracts.label)}</button></div>
        ${residual}</div>
      <div class="content-heading"><h2>${PURPOSES[cur.purpose].label} in ${country()}</h2>${status(pv[0], pv[1])}</div>
      <div class="entry"><p style="margin:0">${esc(A.purpose.text)}${A.purpose.basis.length ? ' Basis: ' + A.purpose.basis.map(([l, u]) => ext(u, l)).join(', ') + '.' : ''}</p></div>
      ${A.status === 'protected' ? pathways(A) : ''}
      <div class="bottom-grid">
        <div><h3 class="section-title">${ic('circle-help')}Missing information</h3>${gaps}<button class="link" data-t="actions">View next actions ${ic('arrow-right')}</button></div>
        <div class="validation-box"><h3 class="section-title">${ic('user-check')}Human review</h3>
          <div class="validation-content"><span class="dimension-icon">${ic(cur.review ? 'badge-check' : 'hourglass')}</span>
            <p><strong>${cur.review ? esc(cur.review.decision) : 'Awaiting review'}</strong>${cur.review ? `${esc(cur.review.who)}, ${cur.review.t.toLocaleDateString('en-GB')}` : 'The preliminary assessment has not been approved by an expert.'}</p></div>
          <button class="link" data-t="validation">Go to validation ${ic('arrow-right')}</button></div>
      </div>`;
  },

  evidence: A => {
    if (editing) return `<div class="content-heading"><h2>Edit facts</h2><button class="link" style="margin:0" data-edit="0">${ic('check')}Done</button></div>
      <div class="entry-list">${A.comps.map((c, ci) => `<div class="entry">
        <div class="entry-head"><input class="field" type="text" data-c="${ci}" data-k="label" value="${esc(c.label)}" style="font-weight:700;max-width:320px"><button class="link" style="margin:0;color:var(--muted)" data-del="${ci}">${ic('trash-2')}Remove</button></div>
        ${c.authors.map((a, ai) => `<div class="edit-grid"><input type="text" data-c="${ci}" data-a="${ai}" data-k="name" value="${esc(a.name)}" placeholder="Author name">
          <input type="number" data-c="${ci}" data-a="${ai}" data-k="born" value="${a.born ?? ''}" placeholder="Born"><input type="number" data-c="${ci}" data-a="${ai}" data-k="died" value="${a.died ?? ''}" placeholder="Died">
          <label><input type="checkbox" data-c="${ci}" data-a="${ai}" data-k="anonymous" ${a.anonymous ? 'checked' : ''}>Anonymous</label></div>`).join('')}
        <div class="checks"><label>First published <input class="field" type="number" data-c="${ci}" data-k="published" value="${c.published ?? ''}" style="width:84px"></label>
          <label><input type="checkbox" data-c="${ci}" data-k="photo" ${c.kind === 'photo' ? 'checked' : ''}>Photograph</label>
          ${c.kind === 'photo' ? `<label><input type="checkbox" data-c="${ci}" data-k="reservation" ${c.reservation === false ? '' : 'checked'}>Copyright notice printed</label>` : ''}
          <button class="link" style="margin:0" data-addauthor="${ci}">${ic('user-plus')}Co-author</button></div>
      </div>`).join('')}</div>
      <button class="btn" id="addcomp" style="margin-top:12px">${ic('plus')}Add component</button>`;
    let n = 0;
    return `<div class="content-heading"><h2>Evidence and provenance</h2><button class="link" style="margin:0" data-edit="1">${ic('pencil')}Edit facts</button></div>
      <div class="entry-list">${A.comps.flatMap((c, ci) => c.authors.map((a, ai) => {
        const id = `E-${String(++n).padStart(2, '0')}`;
        const [tone, label] = a.source ? ['ok', 'Linked'] : a.anonymous ? ['warn', 'Anonymous'] : a.died ? ['warn', 'Example fact'] : ['warn', 'Evidence gap'];
        const body = a.anonymous ? `No author named. ${c.published ? `First published ${c.published}.` : 'Publication date unknown.'}`
          : `${a.name || 'Unnamed author'}: born ${a.born ?? 'unknown'}, died ${a.died ?? 'unknown'}.${c.published ? ` First published ${c.published}.` : c.created ? ` Created ${c.created}.` : ''}`;
        return `<div class="entry"><div class="entry-head"><h3>${esc(c.label)}</h3>${status(tone, label)}</div>
          <p>${esc(body)}</p>
          <span class="code">${id} · ${a.source ? esc(a.source) + ' · confirmed by user' : 'example record · not externally verified'}</span>
          ${a.anonymous || !a.name ? '' : `<div class="entry-tools"><button class="link" data-wd="${ci}:${ai}">${ic('search')}Look up in Wikidata</button></div>`}
          ${(wd[a.name] || []).map(x => `<div class="cand">${x.error ? esc(x.error) : `${ext(`https://www.wikidata.org/wiki/${x.id}`, x.id)} <b>${esc(x.label)}</b> <span class="small-muted">${x.born ?? '?'}–${x.died ?? '?'} · ${esc(x.desc || '')}</span><button class="link" data-use="${ci}:${ai}:${x.id}">Use these dates</button>`}</div>`).join('')}
        </div>`;
      })).join('')}</div>`;
  },

  actions: A => `<div class="content-heading"><h2>Next actions</h2><span class="small-muted">${A.actions.length} open</span></div>
    <div class="entry-list">${A.actions.map(a => `<div class="entry"><div class="entry-head"><h3>${esc(a.text)}</h3>${status({ high: 'bad', medium: 'warn', low: 'neutral' }[a.pr], a.pr[0].toUpperCase() + a.pr.slice(1))}</div>
      <p>${a.who}${a.tool?.startsWith('http') ? ' · ' + ext(a.tool, a.tool.replace('https://', '')) : ''}</p></div>`).join('') || '<div class="entry"><p style="margin:0">No open actions.</p></div>'}</div>`,

  map: A => `<div class="content-heading"><h2>Where an exception may apply</h2><span class="small-muted">${PURPOSES[cur.purpose].label} · EU-27</span></div>
    <div class="entry"><div class="tiles">${EU.map(cc => `<div class="tile t-${A.exceptions[cc]} ${cc === cur.jurisdiction ? 'cur' : ''}" title="${cc}">${cc}</div>`).join('')}</div>
      <div class="legend"><span><i class="t-yes"></i>${A.status === 'pd' ? 'Public domain' : 'Exception applies'}</span><span><i class="t-conditional"></i>Under conditions</span><span><i class="t-no"></i>Licence needed</span><span><i class="t-nodata"></i>Not modelled</span></div>
      <p>${A.status === 'pd' ? 'The 70-year term is harmonised, but national transitional rules can still differ.' :
        cur.purpose === 'exhibition' ? 'Art. 5(3)(j) InfoSoc is optional. Values for PL, DE, NL, HU and PT are placeholders until the reCreating Europe dataset is loaded.' :
        'Either a mandatory DSM exception or none. National implementations differ in detail.'}</p></div>`,

  validation: A => `<div class="content-heading"><h2>Rights statement</h2><span class="small-muted">RightsStatements.org / Creative Commons</span></div>
    <table><tr><th>Current</th><th>Suggested</th><th>Result</th></tr>
      <tr><td>${cur.existingStatement ? esc(STATEMENTS[cur.existingStatement].label) : '<span class="small-muted">None</span>'}</td><td>${ext(STATEMENTS[A.statement].uri, STATEMENTS[A.statement].label)}</td>
      <td>${!cur.existingStatement ? status('info', 'Missing') : A.mismatch ? status('bad', 'Mismatch') : status('ok', 'Consistent')}</td></tr></table>
    ${A.mismatch ? `<div class="entry" style="margin-top:10px"><p style="margin:0">${esc(A.mismatch)}</p></div>` : ''}
    <div class="content-heading"><h2>Human review</h2></div>
    <div class="validation-box"><div class="validation-content"><span class="dimension-icon">${ic(cur.review ? 'badge-check' : 'hourglass')}</span>
      <p><strong>${cur.review ? esc(cur.review.decision) : 'Awaiting review'}</strong>${cur.review ? `${esc(cur.review.who)}, ${cur.review.t.toLocaleString('en-GB')}` : 'Nothing is published until a person approves the assessment.'}</p></div>
      <div class="checks" style="margin-top:14px"><input class="field" type="text" id="reviewer" placeholder="Reviewer name" style="max-width:220px">
        <button class="btn primary" data-review="Approved">${ic('check')}Approve</button><button class="btn" data-review="Sent to legal review">Send to legal review</button></div></div>`,

  history: () => `<div class="content-heading"><h2>History</h2><span class="small-muted">This session</span></div>
    <table>${cur.history.map(h => `<tr><td class="small-muted code" style="width:120px;font-size:13.5px">${h.t.toLocaleTimeString('en-GB')}</td><td>${esc(h.text)}</td></tr>`).join('')}</table>`,
};

function pathways(A) {
  const rows = [
    ['Licence', 'key-round', 'low', `From heirs, the publisher or ${JURISDICTIONS[cur.jurisdiction].cmo}.`],
    ...(['allowed', 'conditional'].includes(A.purpose.verdict) ? [['Exception', 'book-check', A.purpose.verdict === 'allowed' ? 'low' : 'medium', A.purpose.basis.map(b => b[0]).join(', ')]] : []),
    ['Out-of-commerce work', 'store', 'low', 'Art. 8 DSM: collective licence or fallback exception, notice on the EUIPO portal.'],
    ...(['book', 'periodical', 'film'].includes(cur.type) ? [['Orphan work', 'search', 'medium', 'Directive 2012/28/EU, only after a documented diligent search.']] : []),
    ['Risk-managed use', 'shield-alert', 'high', 'Documented reasoning and a take-down procedure. The institution carries the risk.'],
  ];
  return `<div class="content-heading"><h2>Reuse pathways</h2><span class="small-muted">Risk is indicative</span></div>
    <div class="dimension-list">${rows.map(([n, i, r, d]) => `<div class="dimension"><button tabindex="-1" style="cursor:default"><span class="dimension-icon">${ic(i)}</span>
      <span class="dimension-text"><span class="dimension-name">${n}</span><span class="dimension-desc">${esc(d)}</span></span>${status({ low: 'ok', medium: 'warn', high: 'bad' }[r], r[0].toUpperCase() + r.slice(1) + ' risk')}</button></div>`).join('')}</div>`;
}

// ---------- Wikidata lookup (deterministic, CORS via origin=*) ----------
async function wikidata(name) {
  const api = 'https://www.wikidata.org/w/api.php?format=json&origin=*&';
  const s = await fetch(api + `action=wbsearchentities&language=en&type=item&limit=7&search=${encodeURIComponent(name)}`).then(r => r.json());
  if (!s.search?.length) return [];
  const e = await fetch(api + `action=wbgetentities&props=claims&ids=${s.search.map(x => x.id).join('|')}`).then(r => r.json());
  const yr = (cl, p) => +(cl[p]?.[0]?.mainsnak?.datavalue?.value?.time?.slice(1, 5)) || null;
  return s.search.map(x => { const cl = e.entities[x.id]?.claims || {}; return { id: x.id, label: x.label, desc: x.description, born: yr(cl, 'P569'), died: yr(cl, 'P570'), human: cl.P31?.some(v => v.mainsnak.datavalue?.value.id === 'Q5') }; })
    .filter(x => x.human).slice(0, 4);
}

// ---------- collection (bulk) assessment ----------
const QUEUE = {
  pd: ['ok', 'Ready to publish', 'Public domain'],
  likely_pd: ['info', 'Needs confirmation', 'Likely public domain'],
  unknown: ['warn', 'Needs research', 'Undetermined'],
  protected: ['bad', 'Licence or exception', 'Protected'],
};

// CSV: identifier;title;type;author;born;died;published;tdm_reservation   (author "anonymous" for anonymous works)
// ponytail: naive split on ';' (no quoting); use a CSV parser when real catalogue exports arrive.
function parseCsv(txt) {
  const lines = txt.trim().split(/\r?\n/).filter(l => l.trim());
  const head = lines.shift().split(';').map(h => h.trim().toLowerCase());
  return lines.map((l, i) => {
    const v = Object.fromEntries(l.split(';').map((x, k) => [head[k], x.trim()]));
    const n = x => (x ? +x : undefined);
    const anon = /^anonym/i.test(v.author || '');
    return {
      id: `ROW-${i + 1}`, identifier: v.identifier, title: v.title || 'Untitled', type: v.type || 'book', typeLabel: v.type || 'book', year: v.published, institution: '', description: '',
      jurisdiction: batch.jurisdiction, purpose: batch.purpose, tdmReservation: v.tdm_reservation || undefined, existingStatement: null,
      components: [{ label: 'Work', authors: [anon ? { anonymous: true } : { name: v.author || '', born: n(v.born), died: n(v.died) }], published: n(v.published) }],
    };
  });
}
const batchRows = () => parseCsv(batch.csv).map(o => ({ o, A: assess(o, asOf) }));

function renderCollection() {
  history.replaceState(null, '', '#collection');
  const rows = batchRows(), shown = rows.map((r, i) => ({ ...r, i })).filter(r => !batch.filter || r.A.status === batch.filter);
  $('#main').innerHTML = `
    <div class="breadcrumb">${ic('layers')}<span>Rights assessment</span>${ic('chevron-right')}${recordPicker()}</div>
    <div class="page-heading"><div>
        <div class="eyebrow">Rights clearance · Collection assessment</div>
        <h1>Collection assessment</h1>
        <p class="subtitle">${rows.length} objects · ${PURPOSES[batch.purpose].label} · ${JURISDICTIONS[batch.jurisdiction].name}</p></div>
      <div class="heading-actions"><label class="btn">${ic('upload')}Import CSV<input type="file" id="csvfile" accept=".csv,.txt" hidden></label><button class="btn primary" id="manifest">${ic('download')}Export rights manifest</button></div></div>
    ${contextSection(batch)}
    <div class="content-heading"><h2>Review queue</h2><span class="small-muted">${batch.filter ? 'Click again to show all' : 'Click a group to filter'}</span></div>
    <div class="queue">${Object.entries(QUEUE).map(([k, [tone, label, st]]) => `<button class="queue-card ${batch.filter === k ? 'on' : ''}" data-q="${k}">
      <span class="queue-num">${rows.filter(r => r.A.status === k).length}</span><span class="queue-label">${label}</span>${status(tone, st)}</button>`).join('')}</div>
    <div class="content-heading"><h2>Objects</h2><span class="small-muted">${shown.length} shown</span></div>
    <table><tr><th>Identifier</th><th>Title</th><th>Author</th><th>Status</th><th>PD&nbsp;from</th><th>Next step</th><th></th></tr>
      ${shown.map(({ o, A, i }) => { const a = o.components[0].authors[0]; return `<tr>
        <td class="code" style="font-size:13.5px;color:var(--primary)">${esc(o.identifier)}</td><td><b>${esc(o.title)}</b><div class="small-muted">${esc(o.type)} · ${o.year ?? ''}</div></td>
        <td>${a.anonymous ? 'Anonymous' : `${esc(a.name)} <span class="small-muted">${a.born ?? '?'}–${a.died ?? '?'}</span>`}</td>
        <td>${status(QUEUE[A.status][0], QUEUE[A.status][2])}</td><td class="code" style="font-size:13.5px">${A.comps[0].result.pdFrom ?? '–'}</td>
        <td class="small-muted">${esc(A.status === 'pd' ? `Publish with ${STATEMENTS[A.statement].label}.` : (A.actions.find(x => x.who !== 'Registrar') ?? A.actions[0])?.text ?? A.purpose.text)}</td>
        <td><button class="link" style="margin:0" data-open="${i}">Open ${ic('arrow-right')}</button></td></tr>`; }).join('')}</table>
    <details class="entry" style="margin-top:16px"><summary style="cursor:pointer;font-weight:700">Catalogue metadata (CSV)</summary>
      <p>Columns: identifier; title; type; author; born; died; published; tdm_reservation. Use “anonymous” as author for anonymous works.</p>
      <textarea id="csv" spellcheck="false" style="width:100%;height:220px;font-family:var(--mono);font-size:13px;border:1px solid var(--line);border-radius:6px;padding:10px;margin-top:8px">${esc(batch.csv)}</textarea>
      <button class="btn" id="applycsv" style="margin-top:10px">${ic('refresh-cw')}Assess again</button></details>
    <div class="record-footer"><span class="footer-left">${ic('clock')}Assessed: ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}<span>·</span>Rules ${RULES_VERSION.split(' ')[0]}</span><span class="footer-left">${ic('database')}Each row exports as an RCAR</span></div>`;
  window.lucide?.createIcons();
}

const download = (name, data) => Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })), download: name }).click();

// ---------- events ----------
document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if (d.p && mode === 'collection') batch.purpose = d.p;
  else if (d.p) { cur.purpose = d.p; log(`Intended use: ${PURPOSES[d.p].label}`); }
  else if (d.t) { tab = d.t; }
  else if (d.dim) { const i = +d.dim; open.has(i) ? open.delete(i) : open.add(i); }
  else if (d.edit) { editing = d.edit === '1'; }
  else if (t.id === 'new') {
    records.push({ id: `RCAR-${String(200 + records.length).padStart(6, '0')}`, custom: true, title: 'New object', type: 'book', typeLabel: 'New object', year: '', institution: '', identifier: '', description: 'Enter the facts in the Evidence tab.',
      jurisdiction: 'PL', purpose: 'online', existingStatement: null, components: [{ label: 'Work', authors: [{ name: '' }] }], history: [{ t: new Date(), text: 'Record created' }] });
    cur = records.at(-1); tab = 'evidence'; editing = true; open.clear();
  }
  else if (t.id === 'addcomp') { cur.components.push({ label: 'New component', authors: [{ name: '' }] }); log('Component added'); }
  else if (d.del) { cur.components.splice(+d.del, 1); if (!cur.components.length) cur.components.push({ label: 'Work', authors: [{ name: '' }] }); log('Component removed'); }
  else if (d.addauthor) { cur.components[+d.addauthor].authors.push({ name: '' }); }
  else if (d.wd) {
    const [ci, ai] = d.wd.split(':').map(Number), a = cur.components[ci].authors[ai];
    t.textContent = 'Searching…';
    try { wd[a.name] = await wikidata(a.name.replace(/\(.*?\)/g, '').trim()); if (!wd[a.name].length) wd[a.name] = [{ error: 'No matching person in Wikidata.' }]; }
    catch { wd[a.name] = [{ error: 'Wikidata is not reachable.' }]; }
    log(`Wikidata lookup: ${a.name}`);
  }
  else if (d.use) {
    const [ci, ai, id] = d.use.split(':'), a = cur.components[+ci].authors[+ai], x = wd[a.name].find(c => c.id === id);
    Object.assign(a, { born: x.born, died: x.died, source: `Wikidata ${id}` }); delete wd[a.name];
    log(`${a.name} linked to Wikidata ${id} (${x.born ?? '?'}–${x.died ?? '?'})`);
  }
  else if (d.review) { cur.review = { decision: d.review, who: $('#reviewer').value || 'Unnamed reviewer', t: new Date() }; log(`${d.review} by ${cur.review.who}`); }
  else if (t.id === 'export') { download(`${cur.id}.rcar.json`, rcar(cur, assess(cur, asOf))); return; }
  else if (t.id === 'manifest') {
    const rows = batchRows();
    download(`dataset-rights-manifest-${batch.purpose}-${batch.jurisdiction}.json`, {
      manifestVersion: '0.1', created: new Date().toISOString(), intendedUse: { purpose: batch.purpose, jurisdiction: batch.jurisdiction, assessedAsOf: asOf },
      summary: Object.fromEntries(Object.keys(QUEUE).map(k => [k, rows.filter(r => r.A.status === k).length])),
      items: rows.map(r => rcar(r.o, r.A, null)),
    }); return;
  }
  else if (d.q) { batch.filter = batch.filter === d.q ? null : d.q; }
  else if (t.id === 'applycsv') { batch.csv = $('#csv').value; batch.filter = null; }
  else if (d.open) {
    const r = batchRows()[+d.open], id = `RCAR-C${String(+d.open + 1).padStart(5, '0')}`;
    cur = records.find(x => x.id === id) || (records.push({ ...structuredClone(r.o), id, history: [{ t: new Date(), text: 'Opened from collection assessment' }] }), records.at(-1));
    mode = 'record'; tab = 'assessment'; open.clear();
  }
  else if (t.id === 'copy') {
    const A = assess(cur, asOf);
    await navigator.clipboard.writeText(`${cur.id}: ${cur.title}\n${country()}, as of ${asOf}\n${BANNER[A.status]}. ${verdictText(A)}\nSuggested statement: ${STATEMENTS[A.statement].label}\n` +
      A.comps.map(c => `- ${c.label}: ${STATUS[c.result.status].label}${c.result.pdFrom ? ` (free from 1 Jan ${c.result.pdFrom})` : ''}`).join('\n') + `\nRules ${RULES_VERSION}. Not legal advice.`);
    t.lastChild.textContent = 'Copied'; return;
  }
  else return;
  render();
});

document.addEventListener('change', e => {
  const el = e.target, d = el.dataset;
  const num = v => v === '' ? undefined : +v;
  if (el.id === 'rec') { if (el.value === 'collection') mode = 'collection'; else { mode = 'record'; cur = records.find(r => r.id === el.value); } open.clear(); editing = false; }
  else if (el.id === 'juris' && mode === 'collection') batch.jurisdiction = el.value;
  else if (el.id === 'csvfile') { el.files[0]?.text().then(txt => { batch.csv = txt; batch.filter = null; render(); }); return; }
  else if (el.id === 'juris') { cur.jurisdiction = el.value; log(`Jurisdiction: ${el.value}`); }
  else if (el.id === 'asof') asOf = +el.value || new Date().getFullYear();
  else if (el.id === 'img') { const f = el.files[0]; if (f) { cur.image = URL.createObjectURL(f); log(`Image added: ${f.name}`); } }
  else if (d.f) { cur[d.f] = el.value || null; log(`${d.f} changed`); }
  else if (d.c != null) {
    const c = cur.components[+d.c], tgt = d.a != null ? c.authors[+d.a] : c;
    if (d.k === 'photo') c.kind = el.checked ? 'photo' : undefined;
    else if (d.k === 'reservation') c.reservation = el.checked;
    else if (d.k === 'anonymous') tgt.anonymous = el.checked;
    else if (['born', 'died', 'published'].includes(d.k)) tgt[d.k] = num(el.value);
    else tgt[d.k] = el.value;
    if (d.a != null && ['born', 'died', 'name'].includes(d.k)) delete tgt.source;
    log(`${c.label}${d.a != null ? `, ${tgt.name}` : ''}: ${d.k} = ${el.type === 'checkbox' ? el.checked : el.value}`);
  }
  else return;
  render();
});

render();
