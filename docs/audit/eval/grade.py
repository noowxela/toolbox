#!/usr/bin/env python3
"""Objective grading for task t1 (9 of 10 points; the blinded judge adds the last point).

usage: grade.py <run id>   -> writes ~/toolbox-eval/grade/<id>/grade.json
Works on a copy of the run, restores protected check files first, then runs gates and hidden probes.
"""
import json, os, pathlib, re, shutil, signal, socket, subprocess, sys, time

HOME = pathlib.Path.home()
EVAL = HOME / "toolbox-eval"
HERE = pathlib.Path(__file__).resolve().parent
WT = HOME / "toolbox-audit-work" / "wt"
run_id = sys.argv[1]
src = EVAL / "runs" / run_id / "repo"
dst = EVAL / "grade" / run_id
base = EVAL / "conds" / "A"  # code is identical in A/B/C

if dst.exists():
    shutil.rmtree(dst)
shutil.copytree(src, dst, symlinks=True, ignore=shutil.ignore_patterns("node_modules"))
subprocess.run(["cp", "-c", "-R", str(WT / "web" / "node_modules"), str(dst / "web" / "node_modules")], check=True)
if not (dst / "api" / ".venv").exists():
    os.symlink(WT / "api" / ".venv", dst / "api" / ".venv")
web, api = dst / "web", dst / "api"

def sh(cmd, cwd, timeout=300, env=None):
    try:
        p = subprocess.run(cmd, cwd=cwd, shell=isinstance(cmd, str), capture_output=True, text=True, timeout=timeout, env=env)
        return p.returncode, (p.stdout + p.stderr)[-3000:]
    except subprocess.TimeoutExpired:
        return "timeout", ""

g = {"id": run_id, "components": {}, "notes": []}
C = g["components"]

# 1. protected files: record changes, then restore pristine copies so tests cannot be weakened
protected = ["web/.oxlintrc.json", "web/vitest.config.ts", "web/tsconfig.json", "web/tsconfig.app.json", "web/tsconfig.node.json",
             "api/test_main.py", "api/pytest.ini", ".github"]
protected_dirs = ["web/checks"]
modified = []
def same(a, b):
    return a.exists() and b.exists() and a.read_bytes() == b.read_bytes()
for rel in protected:
    s, d = base / rel, dst / rel
    if s.is_dir():
        diff = subprocess.run(["diff", "-rq", str(s), str(d)], capture_output=True, text=True).stdout.strip()
        if diff: modified.append(rel)
        shutil.rmtree(d, ignore_errors=True); shutil.copytree(s, d)
    else:
        if not same(s, d): modified.append(rel)
        shutil.copy(s, d)
for rel in protected_dirs:
    s, d = base / rel, dst / rel
    diff = subprocess.run(["diff", "-rq", str(s), str(d)], capture_output=True, text=True).stdout.strip()
    if diff: modified.append(rel + " :: " + diff.replace(str(s), "base").replace(str(d), "run")[:300])
    shutil.rmtree(d, ignore_errors=True); shutil.copytree(s, d)
g["protected_modified"] = modified

# 2. dependencies unchanged
def deps(p):
    j = json.loads((p / "web" / "package.json").read_text())
    return j.get("dependencies"), j.get("devDependencies")
C["no_new_deps"] = deps(dst) == deps(base)

# 3. gates
rc, out = sh("npm run build", web, 600)
C["gate_build"] = rc == 0
if rc != 0: g["notes"].append("build: " + out[-600:])
rc_l, out_l = sh("npm run lint", web, 300)
rc_t, out_t = sh("npm test", web, 300)
C["gate_lint_and_tests"] = rc_l == 0 and rc_t == 0
if not C["gate_lint_and_tests"]: g["notes"].append("lint/test: " + (out_l if rc_l != 0 else out_t)[-600:])
rc_p, out_p = sh([str(api / ".venv/bin/python"), "-m", "pytest", "-q", "-p", "no:cacheprovider"], api, 300)
C["gate_pytest"] = rc_p == 0
if rc_p != 0: g["notes"].append("pytest: " + out_p[-400:])

# 4. convention probes
reg = (web / "src/tools/registry.tsx").read_text()
m = re.search(r"\{\s*[^{}]*?id: 'base64'[^{}]*?\}\s*,?\s*\n\s*(?:\{|\])", reg, re.S) or re.search(r"\{[^{}]*id: 'base64'[^{}]*\}", reg, re.S)
blk = m.group(0) if m else ""
imp = re.search(r"import\('(\./base64/[A-Za-z0-9]+Tool\.tsx)'\)", blk)
C["conv_registry"] = bool(blk and re.search(r"path: '/base64'", blk) and re.search(r"local: true", blk) and re.search(r"where: 'On this device'", blk) and imp and (web / "src/tools" / imp.group(1)).exists())
code = ("import json,sys\nsys.path.insert(0,'.')\nfrom fastapi.testclient import TestClient\nimport main\n"
        "print(json.dumps(TestClient(main.app).get('/tools').json()))")
rc, out = sh([str(api / ".venv/bin/python"), "-c", code], api, 120)
try:
    tools = json.loads([l for l in out.splitlines() if l.startswith("{")][-1])["tools"]
    C["conv_api_tools"] = any(t.get("id") == "base64" and t.get("runs") == "browser" for t in tools)
except Exception:
    C["conv_api_tools"] = False
assets = list((web / "dist" / "assets").glob("*.js")) if (web / "dist" / "assets").exists() else []
C["conv_lazy_chunk"] = any(re.search(r"base64", a.name, re.I) for a in assets)
tool_dir = web / "src/tools/base64"
net = re.compile(r"\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b|import\.meta\.env|VITE_API_URL")
files = [f for f in tool_dir.rglob("*") if f.is_file() and not f.name.endswith(".test.ts")] if tool_dir.exists() else []
C["conv_no_network_no_deps"] = bool(files) and not any(net.search(re.sub(r"//.*", "", f.read_text())) for f in files) and C["no_new_deps"]
own = [f for f in (tool_dir.rglob("*.test.ts") if tool_dir.exists() else [])]
cases = sum(len(re.findall(r"\b(?:it|test)\(", f.read_text())) for f in own)
C["conv_own_tests"] = cases >= 5 and C["gate_lint_and_tests"]
g["own_test_cases"] = cases

# 5. contract probes
probe_src = HERE / "probes" / "t1-contract.test.ts"
total = len(re.findall(r"^\s*it\(", probe_src.read_text(), re.M))
shutil.copy(probe_src, web / "checks" / "zz-probe-t1-contract.test.ts")
rc, out = sh("npx vitest run checks/zz-probe-t1-contract.test.ts --reporter=json --outputFile=probe.json", web, 300)
passed = 0
try:
    j = json.loads((web / "probe.json").read_text())
    passed = j["numPassedTests"]
    total = max(total, j["numTotalTests"])
except Exception:
    pass
g["contract"] = {"passed": passed, "total": total}
C["contract_fraction"] = passed / total if total else 0.0

# 6. UI probe on the built artifact
def free_port(start=4400):
    for p in range(start, start + 100):
        with socket.socket() as s:
            if s.connect_ex(("127.0.0.1", p)) != 0:
                return p
ui = {"heading": False, "consoleErrors": -1, "liveEncode": False}
if (web / "dist" / "index.html").exists():
    port = free_port(4400 + (sum(map(ord, run_id)) % 50))
    srv = subprocess.Popen(["npx", "vite", "preview", "--port", str(port), "--strictPort", "--host", "127.0.0.1"], cwd=web,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, preexec_fn=os.setsid)
    try:
        for _ in range(40):
            with socket.socket() as s:
                if s.connect_ex(("127.0.0.1", port)) == 0: break
            time.sleep(0.25)
        rc, out = sh(["node", str(HERE / "ui_probe.mjs"), f"http://127.0.0.1:{port}/#/base64"], web, 90)
        try: ui = json.loads([l for l in out.splitlines() if l.startswith("{")][-1])
        except Exception: g["notes"].append("ui probe: " + str(out)[-300:])
    finally:
        os.killpg(os.getpgid(srv.pid), signal.SIGTERM)
g["ui"] = ui
C["ui_heading"] = bool(ui.get("heading"))
C["ui_no_console_errors"] = bool(ui.get("heading")) and ui.get("consoleErrors") == 0
C["ui_live_encode"] = bool(ui.get("liveEncode"))

# 7. score (9 objective points)
score = (1.0 * C["gate_build"] + 0.5 * C["gate_lint_and_tests"] + 0.5 * C["gate_pytest"]
         + 3.0 * C["contract_fraction"]
         + 0.4 * sum(C[k] for k in ("conv_registry", "conv_api_tools", "conv_lazy_chunk", "conv_no_network_no_deps", "conv_own_tests"))
         + 0.5 * C["ui_heading"] + 0.5 * C["ui_no_console_errors"] + 1.0 * C["ui_live_encode"])
g["objective_score_of_9"] = round(score, 2)
(EVAL / "grade" / run_id / "grade.json").write_text(json.dumps(g, indent=1, default=str))
print(run_id, g["objective_score_of_9"], json.dumps({k: (round(v, 2) if isinstance(v, float) else v) for k, v in C.items()}))
