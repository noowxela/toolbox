#!/usr/bin/env python3
"""Transcript audit: which text files did the agent actually open, and did it leak outside its clone?

usage: audit.py <run id>  -> prints JSON and writes runs/<id>/audit.json
"""
import json, pathlib, re, shlex, subprocess, sys

HOME = pathlib.Path.home()
EVAL = HOME / "toolbox-eval"
run_id = sys.argv[1]
run = EVAL / "runs" / run_id
repo = run / "repo"
meta = json.loads((run / "meta.json").read_text())
cond = meta["cond"]
initial = subprocess.run(["git", "ls-files"], cwd=EVAL / "conds" / cond, capture_output=True, text=True).stdout.split()
text_files = [f for f in initial if f == "README.md" or f == "CLAUDE.md" or f.startswith("docs/")]
text_dirs = {"docs", "docs/sdd"}

def rel(p: str):
    p = p.strip("'\"")
    if p.startswith(str(repo) + "/"):
        return p[len(str(repo)) + 1:]
    if p.startswith("/private" + str(repo)):
        return p[len("/private" + str(repo)) + 1:]
    return None if p.startswith("/") else p.lstrip("./")

opened, grepped, leaks, tools = set(), set(), [], {}
def note_token(tok: str, how: str):
    r = rel(tok)
    if tok.startswith("/") and r is None:
        if re.search(r"/Users/alexwoon|toolbox-eval|toolbox-audit|\.claude|\.cursor|/Documents/", tok):
            leaks.append(f"{how}: {tok}")
        return
    if r is None: return
    if ".." in r.split("/"):
        leaks.append(f"{how}: {tok}")
    if r in text_files:
        (opened if how in ("Read", "cat") else grepped).add(r)
    elif r.rstrip("/") in text_dirs or r.rstrip("/") == "docs":
        grepped.add(r.rstrip("/") + "/")

for line in (run / "transcript.jsonl").read_text().splitlines():
    try: e = json.loads(line)
    except Exception: continue
    if e.get("type") != "assistant": continue
    for c in e["message"].get("content", []):
        if c.get("type") != "tool_use": continue
        name, inp = c["name"], c.get("input", {})
        tools[name] = tools.get(name, 0) + 1
        if name in ("Read", "Edit", "Write"):
            note_token(inp.get("file_path", ""), "Read" if name == "Read" else name)
        elif name == "Bash":
            cmd = inp.get("command", "")
            try: toks = shlex.split(cmd, posix=True)
            except Exception: toks = cmd.split()
            verb = "cat" if any(t in toks for t in ("cat", "head", "tail", "sed", "less")) else "grep"
            for t in toks:
                note_token(t, verb)
            if re.search(r"/Users/alexwoon|toolbox-eval|\.\./", cmd) and not re.search(re.escape(str(repo)), cmd):
                leaks.append("Bash: " + cmd[:200])
        elif name in ("WebFetch", "WebSearch", "Task", "Agent"):
            leaks.append(f"{name} attempted")
out = {
    "id": run_id, "cond": cond, "text_files_in_cond": text_files,
    "auto_loaded": ["CLAUDE.md"] if "CLAUDE.md" in text_files else [],
    "opened": sorted(opened), "searched_or_listed_only": sorted(grepped - opened),
    "never_touched": sorted(set(text_files) - opened - grepped - {"CLAUDE.md"}),
    "leaks": sorted(set(leaks)), "tool_calls": tools, "valid": not leaks,
}
(run / "audit.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out))
