# Checks the wording of every search landing page (frontend/src/components/landingPages.ts), EN and DE.
# Run from the repo root or from frontend/: python3 ../scripts/check-landing-copy.py (or scripts/check-landing-copy.py).
# Errors fail the run (exit 1): banned wording, ASCII umlauts, title/description length, duplicates, title equal to h1.
# Warnings only report: description outside the 120 to 155 target, a time promise without its definition nearby.
import re, pathlib, sys, collections

root = pathlib.Path(__file__).resolve().parent.parent
src = root / 'frontend/src/components/landingPages.ts'
text = src.read_text(encoding='utf-8')

# Same banned list as scripts/check-service-details.py (house rules for site copy).
BANNED = [r'—', r'–', r' - ', r'\bnot (just|only)\b', r'\binstead of\b', r'\brather than\b', r'\bstatt\b',
          r'\bnicht nur\b', r'\bgratis\b', r'kostenlos', r'unverbindlich', r'\bfree\b',
          r'every finding is (verified|checked|proven)']
# House rule "Deep Scan, not static analysis" binds the app audit pages. Code review and remediation
# describe static analysis (SAST) as the technique itself, so the ban does not apply there.
APP_AUDIT_PAGES = {'app-security-audit', 'gdpr-app-audit', 'app-tracker-sdk-check', 'ai-app-privacy-audit'}
APP_AUDIT_BANNED = [r'static analysis', r'statische Analyse']
# The response and fix promise of managed-soc, penetration-testing, vulnerability-remediation and it-security-graz is set outside
# this check, so those pages keep their wording. These two FAQ questions predate the check; reword them with the rest of that page.
ACCEPTED = {('penetration-testing', 'en', r'\binstead of\b'), ('penetration-testing', 'de', r'\bstatt\b')}
# ASCII stand-ins for umlauts are only checked in German blocks.
ASCII_UMLAUT_DE = [r'\b(ae|oe|ue)ber', r'\bfuer\b', r'\bFuer\b', r'[Pp]ruef', r'loesch', r'[Ll]oesung', r'\bgroess', r'\bsicherheitsluecke']
# Heuristic, so only reported: "not X, but Y" and "nicht X, sondern Y".
CONTRAST = {'en': r'\bnot\b[^.;:]{0,60},?\s*\bbut\b', 'de': r'\bnicht\b[^.;:]{0,60},\s*sondern\b'}
PROMISE = re.compile(r'within 24 hours|within one hour|binnen 24 Stunden|binnen einer Stunde|innerhalb von 24 Stunden|innerhalb einer Stunde', re.I)
DEFINITION = re.compile(r'pull request|patch|merge request|case|Fall übernommen|contained|eingedämmt', re.I)
STR = re.compile(r"'((?:[^'\\]|\\.)*)'")
FIELD = {k: re.compile(r"\n      %s: '((?:[^'\\]|\\.)*)'," % k) for k in ('title', 'description', 'label', 'h1', 'lead')}

errors, warns = [], []
def err(slug, lang, field, msg): errors.append(f'{slug} {lang} {field}: {msg}')
def warn(slug, lang, field, msg): warns.append(f'{slug} {lang} {field}: {msg}')
def unesc(s): return s.replace("\\'", "'").replace('\\\\', '\\')

starts = [(m.start(), m.group(1)) for m in re.finditer(r"^  '?([a-z0-9-]+)'?: \{\s*$", text, re.M)]
if len(starts) != 20: err('*', '*', 'structure', f'expected 20 landing pages, found {len(starts)}')
titles, descs = collections.defaultdict(list), collections.defaultdict(list)

for i, (s, slug) in enumerate(starts):
    block = text[s: starts[i + 1][0] if i + 1 < len(starts) else len(text)]
    m = re.search(r"\n    en: \{(.*?)\n    de: \{(.*)", block, re.S)
    if not m: err(slug, '*', 'structure', 'en/de blocks not found'); continue
    for lang, body in (('en', m[1]), ('de', m[2])):
        f = {}
        for k, rx in FIELD.items():
            r = rx.search(body)
            if not r: err(slug, lang, k, 'missing'); continue
            f[k] = unesc(r[1])
        if 'title' in f:
            n = len(f['title'])
            if n > 60 or n < 25: err(slug, lang, 'title', f'{n} chars, allowed 25 to 60')
            titles[(lang, f['title'])].append(slug)
        if 'description' in f:
            n = len(f['description'])
            if n > 160 or n < 70: err(slug, lang, 'description', f'{n} chars, allowed 70 to 160')
            elif n > 155 or n < 120: warn(slug, lang, 'description', f'{n} chars, target 120 to 155')
            descs[(lang, f['description'])].append(slug)
        if f.get('title') and f.get('h1') and f['title'].split(' · ')[0].strip().lower() == f['h1'].strip().lower():
            err(slug, lang, 'title', 'identical to h1 (title and h1 must say different things)')
        for k in ('lead', 'description'):
            if 'RFI-IRFOS' in f.get(k, ''): warn(slug, lang, k, 'firm name in running text')
        for lit in map(unesc, STR.findall(body)):
            for pat in BANNED + (ASCII_UMLAUT_DE if lang == 'de' else []) + (APP_AUDIT_BANNED if slug in APP_AUDIT_PAGES else []):
                if re.search(pat, lit, re.I if not pat.startswith(r'\bF') else 0) and (slug, lang, pat) not in ACCEPTED:
                    err(slug, lang, 'text', f'banned {pat!r} in: {lit[:70]}')
            if re.search(CONTRAST[lang], lit, re.I): warn(slug, lang, 'text', f'"not X but Y" pattern in: {lit[:70]}')
            if PROMISE.search(lit) and not DEFINITION.search(lit): warn(slug, lang, 'text', f'time promise without definition in: {lit[:70]}')

for kind, table in (('title', titles), ('description', descs)):
    for (lang, value), slugs in table.items():
        if len(slugs) > 1: err(','.join(slugs), lang, kind, f'duplicate {kind}')

for w in warns: print('WARN ', w)
for e in errors: print('ERROR', e)
print(f'{len(starts)} landing pages, {len(errors)} errors, {len(warns)} warnings')
sys.exit(1 if errors else 0)
