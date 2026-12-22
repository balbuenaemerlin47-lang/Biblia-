import re, json, unicodedata
D = json.load(open('/home/user/muerte/src/data.json')); L, Wd = D['lines'], D['words']
def nz(s):
    s = unicodedata.normalize('NFD', s.lower()); return re.sub(r'[^a-z0-9]', '', ''.join(c for c in s if unicodedata.category(c) != 'Mn'))
def has(si, needle):
    if needle in ('start', 'end'): return True
    nd, _, occ = needle.partition('#'); k = int(occ) if occ else 1; c = 0
    for i in range(L[si]['w0'], L[si]['w1'] + 1):
        if nz(Wd[i]['w']).startswith(nz(nd)):
            c += 1
            if c == k: return True
    return False
bad = 0
for f in ['shots.tsx', 'shots2.tsx']:
    s = open('/home/user/muerte/src/' + f).read()
    parts = re.split(r'\n\s{2}(\d+): \{', s)
    for i in range(1, len(parts), 2):
        sc = int(parts[i]); body = parts[i + 1]
        for m in re.finditer(r"(?:at0\(c, |c\.at\(|c\.W\(|c\.since\(|tag\()'([^']+)'", body):
            if not has(sc - 1, m.group(1)): bad += 1; print('MISSING', sc, m.group(1), '|', L[sc - 1]['text'][:90])
for q in json.load(open('/home/user/muerte/src/cues.json')):
    if q.get('w') and not has(q['s'] - 1, q['w']): bad += 1; print('CUE MISSING', q)
print('bad', bad)
