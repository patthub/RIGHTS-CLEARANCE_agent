# RCAR — Rights Clearance Assessment Record (proof of concept)

Static prototype of an AI-supported rights-clearance tool for cultural heritage collections.
**Live:** https://patthub.github.io/RIGHTS-CLEARANCE_agent/

- **No LLM.** Status comes from an explicit, versioned rules engine (`engine.js`) with a full rule trace.
- Component-level assessment (text, translation, illustrations, reproduction), term of protection for PL, DE, NL, HU, PT, joint authorship, anonymous works, PL pre-1994 photograph rule, Art. 14 DSM reproductions.
- Missing death dates → illustrative probabilistic estimate with abstention (P ≥ 0.95), otherwise “undetermined”.
- Purpose-dependent assessment (preservation, online, exhibition, education, TDM, AI training, commercial), EU-27 exceptions map, reuse pathways & risk, next actions.
- Validation of existing rights statements (RightsStatements.org / PDM / CC), human review, audit history, JSON export.
- Live author lookup in Wikidata (birth/death dates, human-approved linking).

Examples: Schulz *Sklepy cynamonowe*, Matejko *Bitwa pod Grunwaldem*, *Kubuś Puchatek* (Milne / Tuwim / Shepard), Stryjeńska *Bożki słowiańskie*, Kollwitz *Die Mütter*, plus two fictional demo objects.
Biographical dates are from general knowledge; legal rules and exception values are **illustrative and unverified by legal experts**. Decision support, not legal advice.

Run locally: any static server (`python3 -m http.server`). Engine self-check: `node test.mjs`.
