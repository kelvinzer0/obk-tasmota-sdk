#!/usr/bin/env python3
"""Bangun src/catalog.ts dari source firmware. Pakai: gen-catalog.py <Tasmota> <OpenBK7231T_App>"""
import json, pathlib, re, subprocess, sys

tas, obk = map(pathlib.Path, sys.argv[1:3])
read = lambda p: p.read_text(errors='ignore')
rev = lambda p: subprocess.check_output(['git', '-C', str(p), 'log', '-1', '--format=%h %cs'], text=True).strip()

macros = {}
for h in [*tas.glob('tasmota/**/*.h'), *tas.glob('tasmota/**/*.ino'), *tas.glob('lib/**/*.h')]:
    if '/language/' in str(h) and h.name != 'en_GB.h': continue
    for name, val in re.findall(r'^\s*#define\s+(D_\w+)\s+((?:"[^"\n]*"|D_\w+|[ \t])+)', read(h), re.M):
        macros.setdefault(name, val.strip())

def resolve(tok, depth=0):
    if tok.startswith('"'):
        return tok[1:-1]
    if tok in macros and depth < 5:
        return ''.join(resolve(t, depth + 1) for t in re.findall(r'"[^"]*"|\w+', macros[tok]))
    raise KeyError(tok)

tasmota, skipped = set(), set()
for f in [*tas.glob('tasmota/**/*.ino'), *tas.glob('tasmota/**/*.cpp')]:
    src = re.sub(r'/\*.*?\*/', '', read(f), flags=re.S)
    src = re.sub(r'//[^\n"]*$', '', src, flags=re.M)
    for body in re.findall(r'const char k\w*Commands\w*\[\]\s*PROGMEM\s*=(.*?);\s*\n', src, re.S):
        body = re.sub(r'//[^\n]*', '', re.sub(r'^\s*#.*$', '', body, flags=re.M))
        parts = []
        for tok in re.findall(r'"[^"]*"|\w+', body):
            try: parts.append(resolve(tok))
            except KeyError: skipped.add(tok)
        prefix, *names = ''.join(parts).split('|')
        tasmota.update(prefix + n for n in names if re.fullmatch(r'\w+', n))

openbeken = {}
for f in obk.glob('src/**/*.c'):
    for name, args in re.findall(r'//cmddetail:\{"name":"(\w+)","args":"((?:[^"\\]|\\.)*)"', read(f)):
        openbeken.setdefault(name, '' if args == 'NULL' else args)

t = sorted(tasmota, key=str.lower)
o = dict(sorted(openbeken.items(), key=lambda kv: kv[0].lower()))
pathlib.Path('src/catalog.ts').write_text(
    '// DIHASILKAN OTOMATIS oleh scripts/gen-catalog.py, jangan diedit.\n'
    f'// Tasmota {rev(tas)} | OpenBeken {rev(obk)}\n'
    f'export const TASMOTA_COMMANDS = {json.dumps(t)} as const;\n'
    f'export const OPENBEKEN_COMMANDS = {json.dumps(o, indent=1)} as const;\n')
print('tasmota', len(t), 'openbeken', len(o), 'both', len({x.lower() for x in t} & {x.lower() for x in o}), 'skipped', sorted(skipped)[:20])
