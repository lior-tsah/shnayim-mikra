"""Builds public/data/*.json: one [chapter, verse, mikra, targum] record per line.

Usage: python3 build-data.py <MAM csv-ajf folder> <Onkelos json folder> <output folder>
Verse numbering follows the common Israeli chumashim (Exodus 20 has 23 verses,
Deuteronomy 5 has 30, Numbers 25 has 18), which is also what Hebcal's aliyot use.
"""
import csv, json, re, sys
from pathlib import Path

mam, onk, out = map(Path, sys.argv[1:4])
EXPECT = dict(Genesis=1533, Exodus=1210, Leviticus=859, Numbers=1288, Deuteronomy=956)

def clean_mikra(s):
    s = s.replace('\u034f', '')
    s = re.sub(r' ?\u05c0+ ?', '\u00a0\u05c0 ', s)
    return re.sub(r' +', ' ', s).strip()

def clean_targum(s):
    s = re.sub(r'<[^>]+>', '', s)
    s = re.sub(r'\s+', ' ', s).strip().rstrip(':׃').strip()
    return s + '׃'

def merge(verses, chapter, first, last):
    """Join verses first..last into `first` and renumber the rest of the chapter."""
    ch = verses[chapter]
    ch[first - 1:last] = [' '.join(ch[first - 1:last])]

for book, total in EXPECT.items():
    ch = {}
    for row in csv.reader(open(mam / f'{book}.csv', encoding='utf-8')):
        c, v = map(int, re.search(r'(\d+):(\d+)$', row[0]).groups())
        text = row[1]
        if row[2]:  # verses with two cantillations: use the verse-by-verse one
            text = row[3] if (book, c, v) == ('Genesis', 35, 22) else row[2]
        ch.setdefault(c, []).append(clean_mikra(text))
        assert len(ch[c]) == v, row[0]
    if book == 'Exodus': merge(ch, 20, 13, 16)
    if book == 'Deuteronomy': merge(ch, 5, 17, 20)
    if book == 'Numbers': ch[26][0] = ch[25].pop() + ' ' + ch[26][0]
    targum = json.load(open(onk / f'{book}.json', encoding='utf-8'))['text']
    rows = []
    for c, t in enumerate(targum, 1):
        assert len(ch[c]) == len(t), (book, c, len(ch[c]), len(t))
        rows += [[c, v, m, clean_targum(o)] for v, (m, o) in enumerate(zip(ch[c], t), 1)]
    assert len(rows) == total, (book, len(rows))
    body = ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows)
    (out / f'{book}.json').write_text(f'[\n{body}\n]\n', encoding='utf-8')
    print(book, len(rows))
