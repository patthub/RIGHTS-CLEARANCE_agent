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
  $('#list').innerHTML = `<h4>Records</h4>` + records.map((r, i) => {
    const st = STATUS[assess(r, asOf).status];
    return `<button class="rec ${r === cur ? 'on' : ''}" data-i="${i}"><span class="dot" style="background:${TONE_COLOR[st.tone]}"></span><span><b>${esc(r.title)}</b><small>${r.id.slice(-3)} · ${r.jurisdiction} · ${st.label}</small></span></button>`;
  }).join('') + `<button class="btn sm" id="new" style="margin:8px 6px">${ic('plus')} New object</button>`;
}

const USE_VERDICT = { allowed: 'Allowed', conditional: 'Conditional', licence: 'Licence required', risk: 'Risk-managed only' };

function render() {
  history.replaceState(null, '', `#${cur.id}/${tab}`);
  renderList();
  const A = assess(cur, asOf), st = STATUS[A.status];
  const tabs = [['assessment', 'Assessment'], ['evidence', 'Facts', A.gaps.length || ''], ['actions', 'Actions', A.actions.length],
    ['map', 'EU map'], ['trace', 'Rule trace'], ['validation', 'Validation', A.mismatch ? '!' : ''], ['history', 'Log']];
  $('#main').innerHTML = `
    <div class="top"><div>
        <div class="crumbs">${cur.id} · ${esc(cur.typeLabel || cur.type)}</div>
        <h1>${esc(cur.title)}</h1></div>
      <div class="row"><button class="btn sm" id="copy">${ic('copy')} Copy</button><button class="btn sm primary" id="export">${ic('download')} JSON</button></div></div>
    <div class="bar card">
      <div class="seg">${Object.entries(PURPOSES).map(([k, p]) => `<button class="${k === cur.purpose ? 'on' : ''}" data-p="${k}" title="${p.label}">${ic(p.icon)} ${p.short}</button>`).join('')}</div>
      <label>${ic('map-pin')}<select id="juris">${Object.entries(JURISDICTIONS).map(([k, v]) => `<option value="${k}" ${k === cur.jurisdiction ? 'selected' : ''}>${k} ${v.name}</option>`).join('')}</select></label>
      <label>${ic('calendar')}<input id="asof" type="number" min="1900" max="2200" value="${asOf}" title="Assess as of year"></label>
    </div>
    <div class="verdict tone-${st.tone}">${ic({ ok: 'circle-check', info: 'info', warn: 'triangle-alert', bad: 'copyright' }[st.tone])}
      <div><b>${st.label}:</b> ${esc(verdictText(A))}</div>
      <dl><dt>Statement</dt><dd>${A.statement}</dd><dt>${PURPOSES[cur.purpose].short}</dt><dd>${USE_VERDICT[A.purpose.verdict]}</dd>${A.objectPdFrom ? `<dt>PD from</dt><dd>${A.objectPdFrom}</dd>` : ''}</dl></div>
    <div class="layout">
      ${objectCard()}
      <div>
        <div class="tabs">${tabs.map(([k, l, n]) => `<button class="tab ${k === tab ? 'on' : ''}" data-t="${k}">${l}${n ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div>
        <div id="tabbody">${TABS[tab](A)}</div>
      </div>
    </div>`;
  window.lucide?.createIcons();
}

function verdictText(A) {
  const names = st => A.comps.filter(c => c.result.status === st).map(c => c.label).join(', ');
  if (A.status === 'pd') return `All components free in ${JURISDICTIONS[cur.jurisdiction].name}.`;
  if (A.status === 'protected') return `${names('protected')}.`;
  if (A.status === 'likely_pd') return 'Needs human confirmation before publication.';
  const missing = A.gaps.filter(g => g.kind === 'fact').length;
  return `${missing} missing fact${missing === 1 ? '' : 's'}, see Facts.`;
}

function objectCard() {
  const f = (k, label, v, extra = '') => `<dt>${label}</dt><dd><input data-f="${k}" value="${esc(v)}" ${extra}></dd>`;
  return `<aside class="card obj">
    <div class="img">${cur.image ? `<img src="${cur.image}" alt="">` : ic(TYPE_ICON[cur.type] || 'package')}
      <label title="Upload image (not used by the rules)">${ic('upload')}<input type="file" accept="image/*" id="img" hidden></label></div>
    <p class="desc">${esc(cur.description)}</p>
    <dl>
      <dt>Title</dt><dd><textarea data-f="title" rows="1">${esc(cur.title)}</textarea></dd>
      ${f('year', 'Year', cur.year, 'type="number"')}
      <dt>Holder</dt><dd><textarea data-f="institution" rows="1">${esc(cur.institution)}</textarea></dd>
      <dt>ID</dt><dd><textarea data-f="identifier" class="mono" rows="1">${esc(cur.identifier)}</textarea></dd>
      <dt>Type</dt><dd><select data-f="type">${Object.keys(TYPE_ICON).map(t => `<option ${t === cur.type ? 'selected' : ''}>${t}</option>`).join('')}</select></dd>
      <dt>Current</dt><dd><select data-f="existingStatement"><option value="">none</option>${Object.keys(STATEMENTS).map(s => `<option ${s === cur.existingStatement ? 'selected' : ''}>${s}</option>`).join('')}</select></dd>
    </dl></aside>`;
}

const STATUS_CHIP = r => chip(STATUS[r.status].tone, STATUS[r.status].label);
const ext = (u, l) => `<a href="${u}" target="_blank" rel="noopener">${l}</a>`;

const TABS = {
  assessment: A => `
    <table><tr><th>Component</th><th>Author</th><th>Status</th><th>PD from</th><th>Basis</th></tr>
      ${A.comps.map(c => `<tr><td><b>${esc(c.label)}</b></td><td>${c.authors.map(a => `${esc(a.name)} <span class="muted">${a.anonymous ? 'anon.' : `${a.born ?? '?'}–${a.died ?? '?'}`}</span>`).join('<br>')}</td>
        <td>${STATUS_CHIP(c.result)}${c.result.prob != null ? ` <span class="muted mono">p=${c.result.prob.toFixed(2)}</span>` : ''}</td>
        <td class="mono">${c.result.pdFrom ?? (c.result.minPdFrom ? `≥${c.result.minPdFrom}` : c.result.status === 'pd' ? 'n/a' : '?')}</td><td class="muted">${esc(c.result.basis)}</td></tr>`).join('')}
    </table>
    <h3>${PURPOSES[cur.purpose].label}: ${USE_VERDICT[A.purpose.verdict].toLowerCase()}</h3>
    <p>${esc(A.purpose.text)} ${A.purpose.basis.map(([l, u]) => ext(u, l)).join(', ')}</p>
    ${A.status === 'protected' ? pathways(A) : ''}
    ${A.residual.length ? `<h3>Still applies</h3><table>${A.residual.map(r => `<tr><td style="width:140px"><b>${r.title}</b></td><td>${esc(r.text)}</td></tr>`).join('')}</table>` : ''}`,

  evidence: A => `
    ${A.comps.map((c, ci) => `<div class="comp ed">
      <div class="row"><input type="text" data-c="${ci}" data-k="label" value="${esc(c.label)}" class="lbl">
        <label>publ. <input type="number" data-c="${ci}" data-k="published" value="${c.published ?? ''}"></label>
        <label><input type="checkbox" data-c="${ci}" data-k="photo" ${c.kind === 'photo' ? 'checked' : ''}> photo</label>
        ${c.kind === 'photo' ? `<label><input type="checkbox" data-c="${ci}" data-k="reservation" ${c.reservation === false ? '' : 'checked'}> © notice</label>` : ''}
        <button class="icon" data-del="${ci}" title="Remove component">${ic('x')}</button></div>
      ${c.authors.map((a, ai) => `<div class="a"><input type="text" data-c="${ci}" data-a="${ai}" data-k="name" value="${esc(a.name)}" placeholder="Author">
        <input type="number" data-c="${ci}" data-a="${ai}" data-k="born" value="${a.born ?? ''}" placeholder="born"><input type="number" data-c="${ci}" data-a="${ai}" data-k="died" value="${a.died ?? ''}" placeholder="died">
        <label><input type="checkbox" data-c="${ci}" data-a="${ai}" data-k="anonymous" ${a.anonymous ? 'checked' : ''}> anon.</label>
        ${a.anonymous ? '<span></span>' : `<button class="btn sm" data-wd="${ci}:${ai}">Wikidata</button>`}
        <span class="src">${a.source ? chip('ok', a.source) : a.anonymous ? chip('warn', 'unconfirmed') : a.died ? chip('neutral', 'unverified') : chip('warn', 'missing')}</span></div>
        ${(wd[a.name] || []).map(x => `<div class="cand">${x.error ? esc(x.error) : `${ext(`https://www.wikidata.org/wiki/${x.id}`, x.id)} <b>${esc(x.label)}</b> <span class="muted">${x.born ?? '?'}–${x.died ?? '?'} · ${esc(x.desc || '')}</span>
          <button class="btn sm" data-use="${ci}:${ai}:${x.id}">Use</button>`}</div>`).join('')}`).join('')}
      <button class="link" data-addauthor="${ci}">+ co-author</button></div>`).join('')}
    <button class="btn sm" id="addcomp">${ic('plus')} Component</button>
    ${A.gaps.length ? `<h3>Gaps</h3><ul>${A.gaps.map(g => `<li><b>${esc(g.component)}:</b> ${esc(g.text)}</li>`).join('')}</ul>` : ''}`,

  actions: A => A.actions.length ? `<table><tr><th>Priority</th><th>Action</th><th>Owner</th></tr>${A.actions.map(a => `<tr><td>${chip({ high: 'bad', medium: 'warn', low: 'info' }[a.pr], a.pr)}</td>
      <td>${esc(a.text)}${a.tool?.startsWith('http') ? ' ' + ext(a.tool, ic('external-link')) : ''}</td><td class="muted">${a.who}</td></tr>`).join('')}</table>` : '<p class="muted">Nothing to do.</p>',

  map: A => `<div class="tiles">${EU.map(cc => `<div class="tile t-${A.exceptions[cc]} ${cc === cur.jurisdiction ? 'cur' : ''}" title="${cc}: ${A.exceptions[cc]}">${cc}</div>`).join('')}</div>
    <div class="legend"><span><i class="t-yes"></i>${A.status === 'pd' ? 'free' : 'exception'}</span><span><i class="t-conditional"></i>conditional</span><span><i class="t-no"></i>licence</span><span><i class="t-nodata"></i>no data</span></div>
    <p class="muted">${A.status === 'pd' ? 'Term is harmonised at 70 years p.m.a.; national transitional rules can still differ.' :
      cur.purpose === 'exhibition' ? 'Art. 5(3)(j) InfoSoc is optional. Values for PL, DE, NL, HU, PT are placeholders until the reCreating Europe dataset is loaded.' :
      'Mandatory DSM exception or none; national implementation details differ.'}</p>`,

  trace: A => `${A.comps.map(c => `<h3>${esc(c.label)} ${STATUS_CHIP(c.result)}</h3><ol class="trace">${c.result.trace.map(t => `<li><code>${t.rule}</code> ${esc(t.text)} ${t.ref ? ext(t.ref, ic('external-link')) : ''}</li>`).join('')}</ol>`).join('')}
    <p class="muted">Rules ${RULES_VERSION}. Object status = most restrictive component. Abstention threshold ${ABSTAIN_THRESHOLD} is not calibrated.</p>`,

  validation: A => `<table><tr><th>Current</th><th>Suggested</th><th></th></tr>
      <tr><td>${cur.existingStatement ?? '<span class="muted">none</span>'}</td><td>${ext(STATEMENTS[A.statement].uri, STATEMENTS[A.statement].label)}</td>
      <td>${!cur.existingStatement ? chip('info', 'missing') : A.mismatch ? chip('bad', 'mismatch') : chip('ok', 'ok')}</td></tr></table>
    ${A.mismatch ? `<p>${esc(A.mismatch)}</p>` : ''}
    <h3>Review</h3>
    <div class="row ed"><input type="text" id="reviewer" placeholder="Reviewer" style="width:200px">
      <button class="btn sm" data-review="Approved">Approve</button><button class="btn sm" data-review="Sent to legal review">Send to lawyer</button></div>
    ${cur.review ? `<p>${chip(cur.review.decision === 'Approved' ? 'ok' : 'warn', cur.review.decision)} ${esc(cur.review.who)}, ${cur.review.t.toLocaleString()}</p>` : ''}`,

  history: () => `<table>${cur.history.map(h => `<tr><td class="muted mono" style="width:150px">${h.t.toLocaleTimeString()}</td><td>${esc(h.text)}</td></tr>`).join('')}</table>`,
};

function pathways(A) {
  const orphan = ['book', 'periodical', 'film'].includes(cur.type);
  const rows = [
    ['Licence', 'low', `Heirs, publisher or ${JURISDICTIONS[cur.jurisdiction].cmo}.`],
    ...(A.purpose.verdict === 'licence' ? [] : [['Exception', A.purpose.verdict === 'allowed' ? 'low' : 'medium', A.purpose.basis.map(b => b[0]).join(', ')]]),
    ['Out of commerce', 'low', 'Art. 8 DSM: CMO licence or fallback exception, EUIPO portal.'],
    ...(orphan ? [['Orphan work', 'medium', 'Dir. 2012/28, after diligent search.']] : []),
    ['Take the risk', 'high', 'Documented reasoning and take-down policy.'],
  ];
  return `<h3>Options</h3><table>${rows.map(([p, r, n]) => `<tr><td style="width:140px"><b>${p}</b></td><td style="width:80px">${chip({ low: 'ok', medium: 'warn', high: 'bad' }[r], r + ' risk')}</td><td>${esc(n)}</td></tr>`).join('')}</table>`;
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
    records.push({ id: `RCAR-${String(200 + records.length).padStart(6, '0')}`, title: 'New object', type: 'book', typeLabel: 'New object', year: '', institution: '', identifier: '', description: '',
      jurisdiction: 'PL', purpose: 'online', existingStatement: null, components: [{ label: 'Work', authors: [{ name: '' }] }], history: [{ t: new Date(), text: 'Record created manually' }] });
    cur = records.at(-1); tab = 'evidence';
  }
  else if (t.id === 'addcomp') { cur.components.push({ label: 'New component', authors: [{ name: '' }] }); log('Component added'); }
  else if (d.del) { cur.components.splice(+d.del, 1); if (!cur.components.length) cur.components.push({ label: 'Work', authors: [{ name: '' }] }); log('Component removed'); }
  else if (d.addauthor) { cur.components[+d.addauthor].authors.push({ name: '' }); }
  else if (d.wd) {
    const [ci, ai] = d.wd.split(':').map(Number), a = cur.components[ci].authors[ai];
    t.textContent = '…';
    try { wd[a.name] = await wikidata(a.name.replace(/\(.*?\)/g, '').trim()); if (!wd[a.name].length) wd[a.name] = [{ error: 'No person found in Wikidata.' }]; }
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
    await navigator.clipboard.writeText(`${cur.id}: ${cur.title}\nJurisdiction: ${cur.jurisdiction}, as of ${asOf}\nStatus: ${STATUS[A.status].label}\nSuggested statement: ${STATEMENTS[A.statement].label}\nPurpose: ${PURPOSES[cur.purpose].label} → ${A.purpose.text}\n` +
      A.comps.map(c => `- ${c.label}: ${STATUS[c.result.status].label}${c.result.pdFrom ? ` (PD from 1 Jan ${c.result.pdFrom})` : ''}`).join('\n') + `\nRules ${RULES_VERSION}. Not legal advice.`);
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
