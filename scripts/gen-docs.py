#!/usr/bin/env python3
"""Generate docs.md dari src/catalog.ts. Pakai: python3 scripts/gen-docs.py"""
import json
import pathlib
import re

root = pathlib.Path(__file__).resolve().parent.parent
text = (root / "src" / "catalog.ts").read_text()

footer = re.search(r"// Tasmota (\S+) ([0-9-]+) \| OpenBeken (\S+) ([0-9-]+)", text)
rev = footer.groups() if footer else ("?", "?", "?", "?")

m = re.search(r"TASMOTA_COMMANDS\s*=\s*(\[.*?\])\s*as const;", text, re.S)
tas = json.loads(m.group(1))
m = re.search(r"OPENBEKEN_COMMANDS\s*=\s*(\{.*?\})\s*as const;", text, re.S)
obk = json.loads(m.group(1))


def groups(names):
    out = {}
    for n in names:
        out.setdefault(n[0].upper(), []).append(n)
    return {k: sorted(v, key=str.lower) for k, v in sorted(out.items())}


def code(s):
    return "`" + s.replace("|", "\\|") + "`"


lines = []
w = lines.append

w("# Referensi Perintah Tasmota & OpenBeken")
w("")
w("Daftar lengkap perintah yang dikenali SDK ini, dihasilkan otomatis dari source code firmware:")
w("")
w(f"- **Tasmota** — {len(tas)} perintah (commit `{rev[0]}`, {rev[1]})")
w(f"- **OpenBeken** — {len(obk)} perintah (commit `{rev[2]}`, {rev[3]})")
w("")
w("Cara pakai di kode:")
w("")
w("```ts")
w("await d.run('Dimmer', 50);            // validasi nama + kirim (Tasmota)")
w("await d.setChannel(1, 0);             // helper OpenBeken")
w("await d.command('Status', 0);         // perintah apa pun tanpa validasi")
w("searchCommands('energy', 'tasmota');  // cari nama perintah")
w("commandArgs('AddChannel');            // format argumen OpenBeken")
w("```")
w("")
w("> Keberadaan perintah di katalog tidak menjamin firmware di perangkatmu memuatnya")
w("> (tergantung build dan driver). Yang divalidasi adalah nama, bukan semua parameter.")
w("> Regenerasi file ini dengan `python3 scripts/gen-catalog.py <path Tasmota> <path OpenBK7231T_App>` lalu `python3 scripts/gen-docs.py`.")
w("")

# ---- Tasmota ----
w("## Tasmota")
w("")
w("Perintah Tasmota tidak menyertakan format argumen di katalog (lihat dokumentasi resmi Tasmota untuk detail parameter).")
w("")
for letter, names in groups(tas).items():
    w(f"### {letter}")
    w("")
    w(", ".join(code(n) for n in names))
    w("")

# ---- OpenBeken ----
w("## OpenBeken")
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

(root / "docs.md").write_text("\n".join(lines).rstrip() + "\n")
print(f"docs.md: tasmota={len(tas)} openbeken={len(obk)} lines={len(lines)}")
