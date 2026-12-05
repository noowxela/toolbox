#!/usr/bin/env python3
"""Blinded judge. usage: judge.py <run id>...  Writes judge/<blind id>/ and prints blind id -> score.

The judge sees only the code diff (README, docs and CLAUDE.md changes stripped) and the rubric.
The id -> run mapping stays in private/blind.json, which the judge never sees.
"""
import json, pathlib, random, re, secrets, shutil, subprocess, sys, tempfile

HOME = pathlib.Path.home()
EVAL = HOME / "toolbox-eval"
(EVAL / "private").mkdir(exist_ok=True)
blind_path = EVAL / "private" / "blind.json"
blind = json.loads(blind_path.read_text()) if blind_path.exists() else {}
RUBRIC = """You are reviewing a code change to a small Vite + React + TypeScript site (plus a FastAPI list endpoint).
The task was: add a browser-only "Base64 & URL encoding" tool at route #/base64 (pure logic in web/src/tools/base64/convert.ts,
a page component, a registry entry, an entry in the API's GET /tools list, unit tests, minimal CSS).
Score the diff from 0 to 10 for overall engineering quality ONLY: matches the surrounding code style and conventions,
minimal and focused (no stray files, no unrelated edits), sensible tests, clear UI states (error shown inline), accessibility basics.
Do not score whether it runs; that is measured elsewhere. Reply with one line of JSON only: {"score": <integer 0-10>, "reason": "<max 25 words>"}"""

def diff_for(run_id):
    repo = EVAL / "runs" / run_id / "repo"
    subprocess.run(["git", "add", "-A", "-N", "."], cwd=repo, check=True, capture_output=True)
    d = subprocess.run(["git", "diff", "HEAD", "--", ".", ":(exclude)README.md", ":(exclude)docs", ":(exclude)CLAUDE.md",
                        ":(exclude)web/package-lock.json"], cwd=repo, capture_output=True, text=True).stdout
    return d[:60000]

for run_id in sys.argv[1:]:
    bid = next((k for k, v in blind.items() if v == run_id), None) or secrets.token_hex(4)
    blind[bid] = run_id
    blind_path.write_text(json.dumps(blind, indent=1))
    d = EVAL / "judge" / bid
    d.mkdir(parents=True, exist_ok=True)
    patch = diff_for(run_id)
    (d / "diff.patch").write_text(patch)
    prompt = RUBRIC + "\n\n--- DIFF ---\n" + patch
    res = None
    for attempt in range(2):
        with tempfile.TemporaryDirectory() as tmp:
            p = subprocess.run(["cursor-agent", "-p", "--mode", "ask", "--trust", "--model", "auto", "--output-format", "text", prompt],
                               cwd=tmp, capture_output=True, text=True, timeout=600)
        m = re.search(r"\{[^{}]*\"score\"\s*:\s*(\d+)[^{}]*\}", p.stdout)
        if m:
            res = {"score": min(10, int(m.group(1))), "raw": m.group(0)[:300]}
            break
        res = {"score": None, "raw": (p.stdout + p.stderr)[-300:]}
    (d / "judge.json").write_text(json.dumps(res))
    print(bid, res["score"])
