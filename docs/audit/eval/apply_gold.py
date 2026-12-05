#!/usr/bin/env python3
"""Harness validation only: apply a reference base64 tool to a run repo. usage: apply_gold.py <repo dir>"""
import pathlib, shutil, sys
repo = pathlib.Path(sys.argv[1]); here = pathlib.Path(__file__).resolve().parent / "gold"
d = repo / "web/src/tools/base64"; d.mkdir(parents=True, exist_ok=True)
for f in ("convert.ts", "convert.test.ts", "Base64Tool.tsx"): shutil.copy(here / f, d / f)
p = repo / "web/src/tools/registry.tsx"; s = p.read_text()
s = s.replace("  {\n    id: 'diff',", """  {
    id: 'base64',
    path: '/base64',
    name: 'Base64 & URL encoding',
    short: 'Base64',
    summary: 'Encode and decode Base64 and URL text. Nothing is uploaded.',
    where: 'On this device',
    local: true,
    Component: lazy(() => import('./base64/Base64Tool.tsx')),
  },
  {
    id: 'diff',""")
p.write_text(s)
p = repo / "api/main.py"; s = p.read_text()
s = s.replace('{"id": "color", "name": "Color converter", "runs": "browser"},', '{"id": "color", "name": "Color converter", "runs": "browser"},\n            {"id": "base64", "name": "Base64 and URL encoding", "runs": "browser"},')
p.write_text(s)
