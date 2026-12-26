# Toolbox agent notes

The agent instructions live in the "For agents" section of `README.md`. This file only keeps the rule table.

Before claiming a UI change is done, prove it with `.cursor/skills/verify-toolbox/SKILL.md` (launch on port 4616, doctor, drive a mapped feature, keep evidence in `/tmp/verify-toolbox-evidence/`, cleanup).

| Rule | Enforced by |
| --- | --- |
| Tool layout, registry, `GET /tools` sync, offline on-device tools | `web/checks/tools.test.ts` and oxlint `no-restricted-globals`, run in CI |
| Type scale and design rules | `web/checks/design.test.ts`, run in CI |
| Docs name existing paths and registered routes; README table matches the registry | `web/checks/docs.test.ts`, run in CI |
| No committed env files or credentials | `web/checks/secrets.test.ts`, run in CI (`npm test` in `web/`) |
| CI runs on pull requests and on every push, including `main` | `.github/workflows/ci.yml` |
| Web lint, tests and build pass; API pytest passes | `npm run lint`, `npm test`, `npm run build` in `web/`; `pytest` in `api/`; run in CI |
