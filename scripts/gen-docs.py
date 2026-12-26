#!/usr/bin/env python3
"""Generate docs.md dari src/catalog.ts + dokumentasi resmi Tasmota.

Pakai: python3 scripts/gen-docs.py [path/ke/Commands.md]
Tanpa argumen, Commands.md diambil dari repo GitHub tasmota/docs (branch master).
Spesifikasi + validasi perintah diambil dari dist/validate.js (jalankan `npm run build` dulu).
"""
import html
import json
import pathlib
import re
import subprocess
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
COMMANDS_URL = "https://raw.githubusercontent.com/tasmota/docs/master/docs/Commands.md"
DOCS_BASE = "https://tasmota.github.io/docs/"

catalog = (ROOT / "src" / "catalog.ts").read_text()
footer = re.search(r"// Tasmota (\S+) ([0-9-]+) \| OpenBeken (\S+) ([0-9-]+)", catalog)
rev = footer.groups() if footer else ("?", "?", "?", "?")

m = re.search(r"TASMOTA_COMMANDS\s*=\s*(\[.*?\])\s*as const;", catalog, re.S)
tas = json.loads(m.group(1))
m = re.search(r"OPENBEKEN_COMMANDS\s*=\s*(\{.*?\})\s*as const;", catalog, re.S)
obk = json.loads(m.group(1))


def load_commands_md() -> str:
    if len(sys.argv) > 1:
        return pathlib.Path(sys.argv[1]).read_text(errors="ignore")
    req = urllib.request.Request(COMMANDS_URL, headers={"User-Agent": "obk-tasmota-sdk-docs"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", "ignore")


def load_specs() -> dict:
    code = (
        "import('./dist/validate.js').then(m => console.log(JSON.stringify("
        "{groups: m.SPEC_GROUPS, specs: m.TASMOTA_SPECS})))"
    )
    out = subprocess.check_output(["node", "--input-type=module", "-e", code], cwd=ROOT, text=True)
    return json.loads(out)


def clean_link(target: str) -> str:
    if target.startswith(("http://", "https://")):
        return target
    if target.startswith("#"):
        return DOCS_BASE + "Commands/" + target
    name, _, frag = target.partition("#")
    name = re.sub(r"\.md$", "", name)
    url = DOCS_BASE + (name + "/" if name else "Commands/")
    return url + ("#" + frag if frag else "")


HTML_TAGS = re.compile(
    r"</?(?:a|b|i|em|strong|ul|ol|li|p|div|span|sup|sub|code|pre|table|tr|td|th)"
    r"(?:\s[^>]*)?>",
    re.I,
)


def clean_markdown(text: str) -> str:
    """Ubah isi tabel Commands.md jadi teks polos yang aman untuk docs.md."""
    text = re.sub(r"<br\s*/?>", "\n", text, flags=re.I)
    text = re.sub(r"<li>", "\n- ", text, flags=re.I)
    # hanya buang tag HTML asli; placeholder seperti <value> / <x> dipertahankan
    text = HTML_TAGS.sub("", text)
    text = html.unescape(text)
    # link markdown -> teks saja (link resmi ditambahkan terpisah)
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r"\1", text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"\1", text)
    text = re.sub(r"\*([^*]+)\*", r"\1", text)
    text = re.sub(r"(?<!\w)_([^_]+)_(?!\w)", r"\1", text)
    text = text.replace("\\>", ">").replace("\\<", "<").replace("`", "")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def parse_tasmota_docs(md: str) -> dict:
    catalog_lower = {n.lower(): n for n in tas}
    docs: dict[str, dict] = {}
    section = None
    for line in md.splitlines():
        m = re.match(r"^### (.*)", line)
        if m:
            section = m.group(1).strip()
            continue
        if not line.strip() or line.startswith(("Command|", "Command |", ":---")):
            continue
        mm = re.search(r"(?<!\\)\|", line)
        if not mm:
            continue
        cell, desc = line[: mm.start()], line[mm.start() + 1 :]
        ids = re.findall(r'class="cmnd" id="([^"]+)"', cell)
        if not ids:
            continue
        text = clean_markdown(desc)
        if not text:
            continue
        for cid in ids:
            low = cid.lower()
            key = catalog_lower.get(low)
            strong = key is not None
            if not key:
                base = re.sub(r"\d+$", "", low)
                if (
                    base != low
                    and base in catalog_lower
                    and base not in {"setoption", "sensor"}
                ):
                    key = catalog_lower[base]
            if not key:
                continue
            prev = docs.get(key)
            entry = {"section": section, "summary": text, "anchor": cid, "strong": strong}
            if not prev or (strong and not prev["strong"]):
                docs[key] = entry
    return docs


def groups(names):
    out = {}
    for n in names:
        out.setdefault(n[0].upper(), []).append(n)
    return {k: sorted(v, key=str.lower) for k, v in sorted(out.items())}


def code(s: str) -> str:
    return "`" + s.replace("|", "\\|").replace("`", "'") + "`"


def cell(s: str) -> str:
    return s.replace("|", "\\|").replace("<", "&lt;").replace(">", "&gt;").replace("\n", " ")


def summary(s: str, limit: int = 200) -> str:
    s = cell(s)
    if len(s) <= limit:
        return s
    cut = s[:limit].rsplit(" ", 1)[0]
    return cut + "…"


tasmota_docs = parse_tasmota_docs(load_commands_md())
spec_data = load_specs()
spec_groups = spec_data["groups"]
specs = spec_data["specs"]
group_order = list(spec_groups.keys())

lines: list[str] = []
w = lines.append

w("# Referensi Perintah Tasmota & OpenBeken")
w("")
w("Daftar lengkap perintah yang dikenali SDK ini, dihasilkan otomatis dari source code firmware")
w("dan dokumentasi resmi Tasmota ([tasmota/docs — Commands](https://github.com/tasmota/docs/blob/master/docs/Commands.md)).")
w("")
w(f"- **Tasmota** — {len(tas)} perintah (commit `{rev[0]}`, {rev[1]}); {len(tasmota_docs)} punya dokumentasi resmi")
w(f"- **OpenBeken** — {len(obk)} perintah (commit `{rev[2]}`, {rev[3]})")
w(f"- **{len(specs)} perintah umum** punya spesifikasi tipe + validasi parameter di SDK")
w("")
w("Cara pakai di kode:")
w("")
w("```ts")
w("await d.run('Dimmer', 50);            // validasi nama + parameter + kirim (Tasmota)")
w("await d.run('Power1', 'ON');          // ON/OFF/TOGGLE/0..4")
w("await d.run('Timer1', '{\"Time\":\"18:00\",\"Action\":1}');")
w("await d.setChannel(1, 0);             // helper OpenBeken")
w("await d.command('Status', 0);         // perintah apa pun tanpa validasi")
w("searchCommands('energy', 'tasmota');  // cari nama perintah")
w("validateTasmotaCommand('CT', 600);    // cek parameter tanpa mengirim -> pesan error")
w("commandArgs('AddChannel');            // format argumen OpenBeken")
w("```")
w("")
w("> `d.run()` memvalidasi parameter perintah Tasmota yang ada di tabel **Perintah umum** di bawah")
w("> (setelah `detect()` atau jika `firmware: 'tasmota'`). Payload kosong selalu valid karena berarti query status.")
w("> Keberadaan perintah di katalog tidak menjamin firmware di perangkatmu memuatnya")
w("> (tergantung build dan driver).")
w("")

# ---- Curated specs ----
w("## Perintah umum Tasmota (tipe & validasi)")
w("")
w("Dikelompokkan berdasarkan kategori pemakaian sehari-hari. Kolom **Nilai** menjelaskan arti parameter;")
w("validator menolak nilai di luar rentang/format yang didokumentasikan.")
w("")
by_group: dict[str, list[tuple[str, dict]]] = {g: [] for g in group_order}
for key, spec in specs.items():
    by_group.setdefault(spec["group"], []).append((key, spec))
for g in group_order:
    items = sorted(by_group.get(g, []), key=lambda kv: kv[0])
    if not items:
        continue
    w(f"### {spec_groups[g]}")
    w("")
    w("| Perintah | Argumen | Nilai | Keterangan |")
    w("|---|---|---|---|")
    for _key, spec in items:
        doc = tasmota_docs.get(_key)
        note = cell(spec["description"])
        if doc:
            note += f" ([docs]({DOCS_BASE}Commands/#{doc['anchor']}))"
        w(f"| {code(spec['syntax'])} | {code(spec['args'])} | {cell(spec['values'])} | {note} |")
    w("")

# ---- Tasmota full list ----
w("## Semua perintah Tasmota")
w("")
w(f"{len(tas)} perintah, dikelompokkan per huruf. Ringkasan diambil dari dokumentasi resmi Tasmota;")
w("perintah tanpa ringkasan belum ada di halaman Commands resmi atau tidak cocok dengan katalog.")
w("")
for letter, names in groups(tas).items():
    w(f"### {letter}")
    w("")
    for n in names:
        doc = tasmota_docs.get(n)
        if doc:
            url = f"{DOCS_BASE}Commands/#{doc['anchor']}"
            w(f"- `{n}` — {summary(doc['summary'])} ([docs]({url}))")
        else:
            w(f"- `{n}`")
    w("")

# ---- OpenBeken ----
w("## Semua perintah OpenBeken")
w("")
w("Format argumen mengikuti `//cmddetail` di source code OpenBeken. Tanda `[]` berarti placeholder argumen; `—` berarti tanpa argumen.")
w("")
w("OpenBeken juga menerima perintah kompatibilitas Tasmota seperti `POWER<n>`, `POWER1`, `Backlog`, dan `Status`.")
w("")
for letter, names in groups(obk).items():
    w(f"### {letter}")
    w("")
    w("| Perintah | Argumen |")
    w("|---|---|")
    for n in names:
        args = obk[n]
        w(f"| {code(n)} | {code(args) if args else '—'} |")
    w("")

w("---")
w("")
w("Dihasilkan oleh `scripts/gen-docs.py` dari `src/catalog.ts`, `src/validate.ts`,")
w("dan dokumentasi resmi [Tasmota Commands](https://tasmota.github.io/docs/Commands/).")
w("Regenerasi: `python3 scripts/gen-catalog.py <path Tasmota> <path OpenBK7231T_App>` -> `npm run docs`.")
w("")

(ROOT / "docs.md").write_text("\n".join(lines).rstrip() + "\n")
matched = sum(1 for n in tas if n in tasmota_docs)
print(f"docs.md: tasmota={len(tas)} (docs={matched}) openbeken={len(obk)} specs={len(specs)} lines={len(lines)}")
