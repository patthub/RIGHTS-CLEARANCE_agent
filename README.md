# RCAR: Rights Clearance Assessment Record (proof of concept)

Static prototype of the AI-supported rights-clearance tool for cultural heritage collections.
Live: https://patthub.github.io/RIGHTS-CLEARANCE_agent/

What it does now:
- Rules engine (`engine.js`) with versioned rules and a rule trace per component. No LLM.
- Object records: component-level assessment (text, translation, illustrations, reproduction), term of protection for PL, DE, NL, HU, PT, joint authorship, anonymous works, PL pre-1994 photographs, Art. 14 DSM.
- Missing death dates: illustrative probabilistic estimate with abstention instead of a guess.
- Intended use: online publication, commercial reuse, AI training (with TDM rights reservation), preservation, exhibition, teaching. EU-27 exceptions map, reuse pathways with indicative risk.
- Agreements as a separate dimension. Validation of existing rights statements, human review, history.
- Export of a structured RCAR (object, intended use, evidence with provenance, applied rules and version, assessment, uncertainties, actions, review status, no authorisation).
- Collection view: catalogue CSV in, review queue out, dataset rights manifest (one RCAR per row) for the CHI and AI-developer scenarios.
- Author lookup in Wikidata with human acceptance.

Biographical dates are from general knowledge; rules and exception values are illustrative and not yet validated by legal experts.

Run locally with any static server (`python3 -m http.server`). Checks: `node test.mjs`.
