# Checks every pop-up text file: six pairs per language, length, banned wording. Run from frontend/: python3 ../scripts/check-service-details.py.
import re, pathlib, sys
root = pathlib.Path('src/components/serviceDetails')
pair = re.compile(r"\[\s*'((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)',?\s*\]", re.S)
banned = [r'—', r'–', r' - ', r'\bnot (just|only)\b', r'\binstead of\b', r'\brather than\b', r'\bstatt\b', r'\bnicht nur\b', r'\bgratis\b', r'kostenlos', r'unverbindlich', r'\bfree\b', r'every finding is (verified|checked|proven)', r'static analysis', r'statische Analyse', r'\b(ae|oe|ue)ber']
bad, slugs = 0, []
for f in sorted(root.glob('*.ts')):
    if f.name == 'index.ts': continue
    s = f.read_text()
    for m in re.finditer(r"^  '([a-z0-9-]+)': \{(.*?)^  \},?$", s, re.S | re.M):
        slug, body = m[1], m[2]; slugs.append(slug)
        for lang in ('de', 'en'):
            block = re.search(r"^    %s: \[(.*?)^    \],?$" % lang, body, re.S | re.M)
            pairs = pair.findall(block[1]) if block else []
            if len(pairs) != 6: print(f.name, slug, lang, 'pairs', len(pairs)); bad += 1
            for i, parts in enumerate(pairs):
                t = ' '.join(parts)
                if len(t) > 1000: print(f.name, slug, lang, i, 'too long', len(t)); bad += 1
                if len(t) < 600: print(f.name, slug, lang, i, 'short', len(t)); bad += 1
                for pat in banned:
                    if re.search(pat, t, re.I): print(f.name, slug, lang, i, 'banned', pat); bad += 1
print(len(slugs), 'services,', len(set(slugs)), 'unique,', bad, 'problems')
