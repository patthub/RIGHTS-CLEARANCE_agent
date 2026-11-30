import { assess, JURISDICTIONS, PURPOSES, STATUS, STATEMENTS, EU, ABSTAIN_THRESHOLD, RULES_VERSION } from './engine.js';
import { EXAMPLES } from './examples.js';

const records = structuredClone(EXAMPLES).map(r => ({ ...r, history: [{ t: new Date(), text: 'Record loaded from example set' }] }));
const [hRec, hTab] = location.hash.slice(1).split('/');
let cur = records.find(r => r.id === hRec) || records[0], tab = hTab || 'assessment', asOf = new Date().getFullYear();
const wd = {}; // Wikidata candidates per author name

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TYPE_ICON = { book: 'book-open', painting: 'frame', photo: 'camera', print: 'stamp', periodical: 'newspaper', sculpture: 'landmark', film: 'film', other: 'package' };
const ic = n => `<i data-lucide="${n}"></i>`;
const TONE_COLOR = { ok: 'var(--ok)', info: 'var(--info)', warn: 'var(--warn)', bad: 'var(--bad)' };
const chip = (tone, text) => `<span class="chip tone-${tone}">${esc(text)}</span>`;
const log = text => cur.history.unshift({ t: new Date(), text });
const $ = s => document.querySelector(s);

function renderList() {
  $('#list').innerHTML = `<h4>Assessment records</h4>` + records.map((r, i) => {
    const st = STATUS[assess(r, asOf).status];
    return `<button class="rec ${r === cur ? 'on' : ''}" data-i="${i}"><b><span class="dot" style="background:${TONE_COLOR[st.tone]}"></span>${esc(r.title)}</b><small>${r.id} · ${r.jurisdiction} · ${esc(st.label.split(' —')[0])}</small></button>`;
  }).join('') + `<div style="padding:12px 8px"><button class="btn sm" id="new">+ New object</button></div>
  <p class="small muted" style="padding:0 10px">Examples use real works; dates are from general knowledge and must be verified in authority files. “demo” objects are fictional.</p>`;
}

function render() {
  history.replaceState(null, '', `#${cur.id}/${tab}`);
  renderList();
  const A = assess(cur, asOf), st = STATUS[A.status], J = JURISDICTIONS[cur.jurisdiction];
  const nEvidence = A.comps.reduce((n, c) => n + (c.authors?.length || 0), 0) + A.gaps.length;
  const tabs = [['assessment', 'Rights assessment'], ['evidence', 'Evidence', nEvidence], ['actions', 'Next actions', A.actions.length],
    ['map', 'Exceptions map'], ['trace', 'Rule trace'], ['validation', 'Validation', A.mismatch ? '!' : ''], ['history', 'History', cur.history.length]];
  $('#main').innerHTML = `
    <div class="crumbs">Rights assessment › Object record › <b>${cur.id}</b></div>
    <div class="titlebar"><div>
      <div class="eyebrow">Rights clearance · assessment record</div>
      <h1>From evidence to an informed decision.</h1>
      <p class="sub">Object rights assessment in the context of its intended use.</p></div>
      <div class="row" style="margin-top:22px"><button class="btn" id="copy">${ic('copy')} Copy record</button><button class="btn primary" id="export">${ic('download')} Export JSON</button></div>
    </div>
    <div class="grid">
      ${objectCard()}
      <div>
        <div class="card panel">
          <div class="row"><h3>${ic('target')} Intended use</h3>
            <div class="ctl">Jurisdiction <select id="juris">${Object.entries(JURISDICTIONS).map(([k, v]) => `<option value="${k}" ${k === cur.jurisdiction ? 'selected' : ''}>${k} · ${v.name}</option>`).join('')}</select>
              Assess as of <input id="asof" type="number" min="1900" max="2200" value="${asOf}"></div></div>
          <div class="uses">${Object.entries(PURPOSES).map(([k, p]) => `<button class="use ${k === cur.purpose ? 'on' : ''}" data-p="${k}">${ic(p.icon)}&nbsp; ${p.label}${k === cur.purpose ? ' ' + ic('circle-check') : ''}</button>`).join('')}</div>
          <div class="meta">${ic('user')} Cultural heritage institution · Preliminary assessment · rules v${RULES_VERSION}</div>
        </div>
        <div class="verdict tone-${st.tone}"><div class="big">${ic({ ok: 'circle-check', info: 'info', warn: 'triangle-alert', bad: 'copyright' }[st.tone])}</div><div>
          <h3>${st.label}</h3><p>${verdictText(A)}</p>
          <div class="kv"><div><span>Suggested statement</span><br><b>${STATEMENTS[A.statement].label}</b></div>
            <div><span>For “${PURPOSES[cur.purpose].label}”</span><br><b>${{ allowed: 'Allowed', conditional: 'Allowed under conditions', licence: 'Licence required', risk: 'Risk-managed use only' }[A.purpose.verdict]}</b></div>
            ${A.objectPdFrom ? `<div><span>Whole object public domain</span><br><b>1 Jan ${A.objectPdFrom} (${J.name})</b></div>` : ''}</div>
        </div></div>
        <div class="tabs">${tabs.map(([k, l, n]) => `<button class="tab ${k === tab ? 'on' : ''}" data-t="${k}">${l}${n ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div>
        <div id="tabbody">${TABS[tab](A)}</div>
        <footer class="rf"><span>${ic('clock')} Assessed: ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · as of ${asOf} · rules ${RULES_VERSION}</span><span>Structured record · ${cur.id}</span></footer>
      </div>
    </div>
    <footer class="rf"><span>RCAR · Transparency. Evidence. Accountability.</span><span>Proof of concept — decision support, not legal advice or permission.</span></footer>`;
  window.lucide?.createIcons();
}

function verdictText(A) {
  const c = A.comps;
  if (A.status === 'pd') return `All ${c.length} component(s) are in the public domain in ${JURISDICTIONS[cur.jurisdiction].name}. Reuse is possible; check residual issues (moral rights, depicted persons, institutional terms).`;
  if (A.status === 'protected') return `${c.filter(x => x.result.status === 'protected').map(x => x.label).join(', ')} remain(s) protected. ${A.purpose.text}`;
  if (A.status === 'likely_pd') return 'The rules point to public domain, but a fact or rule is uncertain. A rights officer must confirm before publication.';
  return `The system abstains: ${A.gaps.filter(g => g.kind === 'fact').length} missing fact(s) could change the outcome. Publishing the complete object requires further review.`;
}

function objectCard() {
  return `<div><div class="card obj"><div class="img">${cur.image ? `<img src="${cur.image}" alt="Uploaded image of the object">` : `<span class="ic-l">${ic(TYPE_ICON[cur.type] || 'package')}</span>`}
      <label>${ic('upload')} Upload image<input type="file" accept="image/*" id="img" hidden></label></div>
    <div class="body">
      <div class="small muted">${ic(TYPE_ICON[cur.type] || 'package')} ${esc(cur.typeLabel || cur.type)}</div>
      <textarea class="t" data-f="title" rows="1" aria-label="Title">${esc(cur.title)}</textarea>
      <div class="desc">${esc(cur.description)}</div>
      <div class="k">Publication / creation year</div><input data-f="year" type="number" value="${esc(cur.year)}">
      <div class="k">Source institution</div><textarea data-f="institution" rows="1">${esc(cur.institution)}</textarea>
      <div class="k">Object identifier</div><input data-f="identifier" class="mono" value="${esc(cur.identifier)}">
      <div class="k">Object type</div><select data-f="type">${Object.keys(TYPE_ICON).map(t => `<option ${t === cur.type ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <div class="k">Current rights statement</div><select data-f="existingStatement"><option value="">— none —</option>${Object.keys(STATEMENTS).map(s => `<option ${s === cur.existingStatement ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <div class="k">Assessment scope</div><b>Work and digital representation</b>
    </div></div>
    <div class="note">${ic('shield-check')} <span>This record documents the assessment and its grounds. It does not grant permission to use the object. The image is auxiliary input only — legal status comes from facts, not pixels.</span></div></div>`;
}

const STATUS_CHIP = r => { const s = STATUS[r.status]; return chip(s.tone, s.label.split(' —')[0]); };

const TABS = {
  assessment: A => `
    <div class="sec-h"><h3>Component-level assessment</h3><span>${A.comps.length} component(s) · each layer of rights assessed separately</span></div>
    <div class="card"><table><tr><th>Component</th><th>Author(s)</th><th>Status in ${cur.jurisdiction}</th><th>Public domain from</th><th>Basis</th></tr>
      ${A.comps.map(c => `<tr><td><b>${esc(c.label)}</b></td><td>${c.authors.map(a => `${esc(a.name)} <span class="muted">${a.anonymous ? '(anonymous)' : `(${a.born ?? '?'}–${a.died ?? '?'})`}</span>`).join('<br>')}</td>
        <td>${STATUS_CHIP(c.result)}${c.result.prob != null ? `<div class="small muted">P(PD) = ${c.result.prob.toFixed(2)}</div>` : ''}</td>
        <td>${c.result.pdFrom ? `1 Jan ${c.result.pdFrom}` : c.result.minPdFrom ? `not before ${c.result.minPdFrom}` : c.result.status === 'pd' ? 'not protected' : '—'}</td><td class="small">${esc(c.result.basis)}</td></tr>`).join('')}
    </table></div>
    <div class="sec-h"><h3>Purpose: ${PURPOSES[cur.purpose].label}</h3></div>
    <div class="card item"><p>${esc(A.purpose.text)}</p>${A.purpose.basis.length ? `<p class="small">Legal basis: ${A.purpose.basis.map(([l, u]) => `<a class="ref" href="${u}" target="_blank" rel="noopener">${l}</a>`).join(' · ')}</p>` : ''}</div>
    ${A.status === 'protected' ? pathways(A) : ''}
    ${A.residual.length ? `<div class="sec-h"><h3>Residual issues</h3><span>apply even in the public domain</span></div>${A.residual.map(r => `<div class="card item"><h4>${r.title}</h4><p class="muted">${esc(r.text)}</p></div>`).join('')}` : ''}`,

  evidence: A => `
    <div class="sec-h"><h3>Evidence and provenance</h3><span>edit facts → the assessment recalculates</span></div>
    ${A.comps.map((c, ci) => `<div class="card item ed"><h4><input type="text" data-c="${ci}" data-k="label" value="${esc(c.label)}" style="font-weight:600;max-width:300px">
        <span class="row small">Published <input type="number" data-c="${ci}" data-k="published" value="${c.published ?? ''}">
        <label><input type="checkbox" data-c="${ci}" data-k="photo" ${c.kind === 'photo' ? 'checked' : ''}> photo</label>
        ${c.kind === 'photo' ? `<label><input type="checkbox" data-c="${ci}" data-k="reservation" ${c.reservation === false ? '' : 'checked'}> © reservation</label>` : ''}
        <button class="btn sm" data-del="${ci}" title="Remove component">✕</button></span></h4>
      <div class="small muted" style="display:grid;grid-template-columns:1fr 80px 80px auto auto;gap:6px"><span>Author</span><span>Born</span><span>Died</span><span></span><span></span></div>
      ${c.authors.map((a, ai) => `<div class="a"><input type="text" data-c="${ci}" data-a="${ai}" data-k="name" value="${esc(a.name)}">
        <input type="number" data-c="${ci}" data-a="${ai}" data-k="born" value="${a.born ?? ''}"><input type="number" data-c="${ci}" data-a="${ai}" data-k="died" value="${a.died ?? ''}">
        <label class="small"><input type="checkbox" data-c="${ci}" data-a="${ai}" data-k="anonymous" ${a.anonymous ? 'checked' : ''}> anonymous</label>
        ${a.anonymous ? '<span></span>' : `<button class="btn sm" data-wd="${ci}:${ai}">Look up in Wikidata</button>`}</div>
        <div class="small" style="margin-left:4px">${a.source ? chip('ok', 'Linked · human-approved') + ` <span class="ref">${esc(a.source)}</span>` : a.anonymous ? chip('warn', 'Anonymity unconfirmed') : a.died ? chip('warn', 'Example fact · not externally verified') : chip('warn', 'Evidence gap')}</div>
        ${(wd[a.name] || []).map(x => `<div class="cand">${x.error ? esc(x.error) : `<a href="https://www.wikidata.org/wiki/${x.id}" target="_blank" class="ref">${x.id}</a> <b>${esc(x.label)}</b> <span class="muted">${esc(x.desc || '')} · ${x.born ?? '?'}–${x.died ?? '?'}</span>
          <button class="btn sm" style="margin-left:auto" data-use="${ci}:${ai}:${x.id}">Use these dates</button>`}</div>`).join('')}`).join('')}
      <button class="btn sm" data-addauthor="${ci}">+ co-author</button></div>`).join('')}
    <button class="btn sm" id="addcomp">+ Add component (e.g. illustrations, translation, preface)</button>
    ${A.gaps.length ? `<div class="sec-h"><h3>Evidence gaps</h3><span>facts that could change the result</span></div>${A.gaps.map(g => `<div class="card item"><h4>${esc(g.component)} ${chip('warn', g.kind === 'legal' ? 'Legal verification' : 'Evidence gap')}</h4><p class="muted">${esc(g.text)}</p></div>`).join('')}` : ''}
    <p class="small muted">Entity linking is done by deterministic lookup (Wikidata API) with human acceptance. In the full tool: VIAF, GND, ISNI, national authority files; LLM only as re-ranker for hard matches.</p>`,

  actions: A => `<div class="sec-h"><h3>Next actions</h3><span>generated from gaps and status</span></div>
    ${A.actions.length ? A.actions.map(a => `<div class="card item"><h4>${esc(a.text)} ${chip({ high: 'bad', medium: 'warn', low: 'info' }[a.pr], a.pr)}</h4>
      <p class="small muted">Owner: ${a.who}${a.tool ? ` · ${a.tool.startsWith('http') ? `<a href="${a.tool}" target="_blank">${a.tool}</a>` : a.tool}` : ''}</p></div>`).join('') : '<div class="card item">No open actions.</div>'}`,

  map: A => `<div class="sec-h"><h3>Where an exception may apply: ${PURPOSES[cur.purpose].label}</h3><span>EU-27</span></div>
    <div class="card panel"><div class="tiles">${EU.map(cc => `<div class="tile t-${A.exceptions[cc]} ${cc === cur.jurisdiction ? 'cur' : ''}" title="${cc}: ${A.exceptions[cc]}">${cc}</div>`).join('')}</div>
    <div class="legend"><span><i class="t-yes"></i>${A.status === 'pd' ? 'Public domain / exception available' : 'Exception available'}</span><span><i class="t-conditional"></i>Under conditions</span><span><i class="t-no"></i>No exception — licence</span><span><i class="t-nodata"></i>Not modelled in PoC</span></div>
    <p class="small muted">${A.status === 'pd' ? 'Term of protection is harmonised (70 years p.m.a.), but transitional national rules may differ — check other jurisdictions before cross-border use.' :
      cur.purpose === 'exhibition' ? 'Art. 5(3)(j) InfoSoc is optional; values for PL, DE, NL, HU, PT are illustrative placeholders to be replaced with the reCreating Europe / copyrightflexibilities.eu dataset.' :
      'Mandatory DSM exceptions apply in all Member States, though national implementation details differ (Trapova & Jütte 2023).'}</p></div>`,

  trace: A => `<div class="sec-h"><h3>Rule trace</h3><span>explicit, versioned rules · ${RULES_VERSION}</span></div>
    ${A.comps.map(c => `<div class="card item"><h4>${esc(c.label)} ${STATUS_CHIP(c.result)}</h4><ol class="trace">${c.result.trace.map(t => `<li><code>${t.rule}</code> ${esc(t.text)} ${t.ref ? `<a class="small" href="${t.ref}" target="_blank" rel="noopener">source ↗</a>` : ''}</li>`).join('')}</ol></div>`).join('')}
    <p class="small muted">Object status = most restrictive component. Abstention threshold P ≥ ${ABSTAIN_THRESHOLD} is illustrative; in the project it would be set by conformal calibration on an expert-labelled benchmark.</p>`,

  validation: A => `<div class="sec-h"><h3>Validation of the existing rights statement</h3></div>
    <div class="card item"><table><tr><th>Current</th><th>Suggested</th><th>Result</th></tr>
      <tr><td>${cur.existingStatement ? STATEMENTS[cur.existingStatement].label : '<span class="muted">none</span>'}</td><td><a href="${STATEMENTS[A.statement].uri}" target="_blank">${STATEMENTS[A.statement].label}</a></td>
      <td>${!cur.existingStatement ? chip('info', 'Missing') : A.mismatch ? chip('bad', 'Mismatch') : chip('ok', 'Consistent')}</td></tr></table>
      ${A.mismatch ? `<p>${esc(A.mismatch)}</p>` : ''}</div>
    <div class="sec-h"><h3>Human review</h3><span>the system never publishes on its own</span></div>
    <div class="card item ed"><div class="row"><input type="text" id="reviewer" placeholder="Reviewer name / role" style="max-width:260px">
      <button class="btn sm" data-review="Approved">Approve assessment</button><button class="btn sm" data-review="Returned for legal review">Return for legal review</button></div>
      ${cur.review ? `<p class="small">${chip(cur.review.decision === 'Approved' ? 'ok' : 'warn', cur.review.decision)} by ${esc(cur.review.who)} · ${cur.review.t.toLocaleString()}</p>` : ''}</div>`,

  history: () => `<div class="sec-h"><h3>History</h3><span>audit log of this session</span></div>
    <div class="card"><table>${cur.history.map(h => `<tr><td class="small muted" style="width:170px">${h.t.toLocaleString()}</td><td>${esc(h.text)}</td></tr>`).join('')}</table></div>`,
};

function pathways(A) {
  const orphan = ['book', 'periodical', 'film'].includes(cur.type);
  const rows = [
    ['Licence from rightholder / CMO', 'low', `Negotiate with heirs, publisher or ${JURISDICTIONS[cur.jurisdiction].cmo}.`],
    ['Exception-based use', { allowed: 'low', conditional: 'medium', licence: 'n/a', risk: 'medium' }[A.purpose.verdict], A.purpose.basis.map(b => b[0]).join(', ') || 'No exception covers this purpose.'],
    ['Out-of-commerce regime (Art. 8 DSM)', 'low', 'Non-commercial online use via CMO licence or fallback exception; register on EUIPO portal.'],
    ...(orphan ? [['Orphan works (Dir. 2012/28)', 'medium', 'Only if rightholders cannot be found after diligent search.']] : []),
    ['Risk-managed use', 'high', 'Publish with take-down policy and documented reasoning. Institution bears the risk.'],
  ];
  return `<div class="sec-h"><h3>Reuse pathways & risk</h3><span>risk matrix (illustrative)</span></div>
    <div class="card"><table><tr><th>Pathway</th><th>Legal risk</th><th>Notes</th></tr>${rows.map(([p, r, n]) => `<tr><td><b>${p}</b></td><td>${r === 'n/a' ? '<span class="muted">n/a</span>' : chip({ low: 'ok', medium: 'warn', high: 'bad' }[r], r)}</td><td class="small">${esc(n)}</td></tr>`).join('')}</table></div>`;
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

// ---------- events ----------
document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if (d.i) { cur = records[+d.i]; tab = 'assessment'; }
  else if (d.p) { cur.purpose = d.p; log(`Intended use set to “${PURPOSES[d.p].label}”`); }
  else if (d.t) tab = d.t;
  else if (t.id === 'new') {
    records.push({ id: `RCAR-${String(200 + records.length).padStart(6, '0')}`, title: 'New object', type: 'book', typeLabel: 'New object', year: '', institution: '', identifier: '', description: 'Enter facts in the “Evidence & facts” tab.',
      jurisdiction: 'PL', purpose: 'online', existingStatement: null, components: [{ label: 'Work', authors: [{ name: '' }] }], history: [{ t: new Date(), text: 'Record created manually' }] });
    cur = records.at(-1); tab = 'evidence';
  }
  else if (t.id === 'addcomp') { cur.components.push({ label: 'New component', authors: [{ name: '' }] }); log('Component added'); }
  else if (d.del) { cur.components.splice(+d.del, 1); if (!cur.components.length) cur.components.push({ label: 'Work', authors: [{ name: '' }] }); log('Component removed'); }
  else if (d.addauthor) { cur.components[+d.addauthor].authors.push({ name: '' }); }
  else if (d.wd) {
    const [ci, ai] = d.wd.split(':').map(Number), a = cur.components[ci].authors[ai];
    t.textContent = 'Searching…';
    try { wd[a.name] = await wikidata(a.name.replace(/\(.*?\)/g, '').trim()); if (!wd[a.name].length) wd[a.name] = [{ error: 'No matching person found in Wikidata — candidate for diligent search.' }]; }
    catch { wd[a.name] = [{ error: 'Wikidata not reachable.' }]; }
    log(`Wikidata lookup for “${a.name}”`);
  }
  else if (d.use) {
    const [ci, ai, id] = d.use.split(':'), a = cur.components[+ci].authors[+ai], x = wd[a.name].find(c => c.id === id);
    Object.assign(a, { born: x.born, died: x.died, source: `Wikidata ${id}` }); delete wd[a.name];
    log(`Linked ${a.name} → Wikidata ${id} (${x.born ?? '?'}–${x.died ?? '?'}), accepted by user`);
  }
  else if (d.review) { cur.review = { decision: d.review, who: $('#reviewer').value || 'anonymous reviewer', t: new Date() }; log(`${d.review} by ${cur.review.who}`); }
  else if (t.id === 'export') {
    const blob = new Blob([JSON.stringify({ record: { ...cur, image: undefined }, assessment: assess(cur, asOf) }, null, 2)], { type: 'application/json' });
    Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${cur.id}.json` }).click(); return;
  }
  else if (t.id === 'copy') {
    const A = assess(cur, asOf);
    await navigator.clipboard.writeText(`${cur.id} — ${cur.title}\nJurisdiction: ${cur.jurisdiction}, as of ${asOf}\nStatus: ${STATUS[A.status].label}\nSuggested statement: ${STATEMENTS[A.statement].label}\nPurpose: ${PURPOSES[cur.purpose].label} → ${A.purpose.text}\n` +
      A.comps.map(c => `- ${c.label}: ${STATUS[c.result.status].label}${c.result.pdFrom ? ` (PD from 1 Jan ${c.result.pdFrom})` : ''}`).join('\n') + `\nRules ${RULES_VERSION}. Decision support, not legal advice.`);
    t.textContent = 'Copied'; return;
  }
  else return;
  render();
});

document.addEventListener('change', e => {
  const el = e.target, d = el.dataset;
  const num = v => v === '' ? undefined : +v;
  if (el.id === 'juris') { cur.jurisdiction = el.value; log(`Jurisdiction set to ${el.value}`); }
  else if (el.id === 'asof') asOf = +el.value || new Date().getFullYear();
  else if (el.id === 'img') { const f = el.files[0]; if (f) { cur.image = URL.createObjectURL(f); log(`Image uploaded: ${f.name} (auxiliary input, not used by the rules)`); } }
  else if (d.f) { cur[d.f] = el.value || null; log(`Field “${d.f}” changed`); }
  else if (d.c != null) {
    const c = cur.components[+d.c], tgt = d.a != null ? c.authors[+d.a] : c;
    if (d.k === 'photo') c.kind = el.checked ? 'photo' : undefined;
    else if (d.k === 'reservation') c.reservation = el.checked;
    else if (d.k === 'anonymous') tgt.anonymous = el.checked;
    else if (['born', 'died', 'published'].includes(d.k)) tgt[d.k] = num(el.value);
    else tgt[d.k] = el.value;
    if (d.a != null && ['born', 'died', 'name'].includes(d.k)) delete tgt.source;
    log(`Fact edited: ${c.label}${d.a != null ? ` / ${tgt.name}` : ''} → ${d.k} = ${el.type === 'checkbox' ? el.checked : el.value}`);
  }
  else return;
  render();
});

render();
