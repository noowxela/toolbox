#!/usr/bin/env python3
"""Build the three single-commit eval repos (A, B, C) under ~/toolbox-eval/conds.

All three share identical code (the audit branch at BASE_COMMIT, minus web/checks/docs.test.ts,
which lints the text under test). Only README.md, docs/, and CLAUDE.md differ.
  A  full current text: pre-audit README + every pre-audit doc + CLAUDE.md (tech-lead-sdd rule body)
  B  domain-only: tip README + pre-audit docs/architecture.md, design.md, risk.md
  C  minimal root: tip README only (its "For agents" section is the root instruction)
"""
import os, shutil, subprocess, sys, pathlib

HOME = pathlib.Path.home()
WT = HOME / "toolbox-audit-work" / "wt"
OUT = HOME / "toolbox-eval" / "conds"
BASE_COMMIT = sys.argv[1]  # sha of the audit-branch commit whose code is used
PRE = "pre-audit"
TEXT_PATHS = ["README.md", "docs", "CLAUDE.md", "web/checks/docs.test.ts"]

def sh(*a, cwd=None, **k):
    return subprocess.run(a, cwd=cwd, check=True, capture_output=True, text=True, **k).stdout

def git_show(rev, path):
    return subprocess.run(["git", "show", f"{rev}:{path}"], cwd=WT, check=True, capture_output=True).stdout

def build(name, files):
    d = OUT / name
    if d.exists():
        shutil.rmtree(d)
    d.mkdir(parents=True)
    tar = subprocess.run(["git", "archive", BASE_COMMIT], cwd=WT, check=True, capture_output=True).stdout
    subprocess.run(["tar", "-x", "-C", str(d)], input=tar, check=True)
    for p in TEXT_PATHS:
        t = d / p
        if t.is_dir():
            shutil.rmtree(t)
        elif t.exists():
            t.unlink()
    for rel, data in files.items():
        t = d / rel
        t.parent.mkdir(parents=True, exist_ok=True)
        t.write_bytes(data)
    env = dict(os.environ, GIT_AUTHOR_NAME="eval", GIT_AUTHOR_EMAIL="eval@example.invalid",
               GIT_COMMITTER_NAME="eval", GIT_COMMITTER_EMAIL="eval@example.invalid",
               GIT_AUTHOR_DATE="2026-01-01T00:00:00Z", GIT_COMMITTER_DATE="2026-01-01T00:00:00Z")
    sh("git", "init", "-q", "-b", "main", cwd=d)
    sh("git", "add", "-A", cwd=d)
    subprocess.run(["git", "commit", "-q", "-m", "init"], cwd=d, check=True, env=env)
    return d

tip_readme = git_show(BASE_COMMIT, "README.md")
pre_docs = sh("git", "ls-tree", "-r", "--name-only", PRE, "docs", cwd=WT).split()
pre_all = {p: git_show(PRE, p) for p in pre_docs}
pre_all["README.md"] = git_show(PRE, "README.md")
rule = (HOME / ".cursor/rules/tech-lead-sdd.mdc").read_text(encoding="utf-8")
claude_md = rule.split("---\n", 2)[2].lstrip("\n").encode("utf-8")
pre_all["CLAUDE.md"] = claude_md

A = pre_all
B = {"README.md": tip_readme, **{p: pre_all[p] for p in ("docs/architecture.md", "docs/design.md", "docs/risk.md")}}
C = {"README.md": tip_readme}

for name, files in (("A", A), ("B", B), ("C", C)):
    d = build(name, files)
    print(name, sum(len(v) for v in files.values()), "text bytes", sh("git", "rev-parse", "--short", "HEAD", cwd=d).strip())

# code-only tree hash must be identical across conditions
def code_tree(d):
    tmp = OUT / "_tmp"
    if tmp.exists():
        shutil.rmtree(tmp)
    shutil.copytree(d, tmp, ignore=shutil.ignore_patterns(".git"))
    for p in TEXT_PATHS:
        t = tmp / p
        if t.is_dir():
            shutil.rmtree(t)
        elif t.exists():
            t.unlink()
    out = subprocess.run("find . -type f | sort | xargs shasum | shasum", shell=True, cwd=tmp, capture_output=True, text=True).stdout
    shutil.rmtree(tmp)
    return out.strip()

hashes = {n: code_tree(OUT / n) for n in "ABC"}
assert len(set(hashes.values())) == 1, hashes
print("code identical across A/B/C:", list(hashes.values())[0][:12])
