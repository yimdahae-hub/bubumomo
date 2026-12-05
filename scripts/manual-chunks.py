"""Cuts the foster care centre manual into retrieval chunks for the knowledge search.

  pdftotext -layout manual.pdf manual.txt
  python3 scripts/manual-chunks.py manual.txt src/data/manual-chunks.json

Only the chapters that describe the current rules are kept. The amendment tables at the front
(they list superseded amounts), the blank forms and the centre's internal operations are left out.
Every chunk keeps the printed page number so an answer can cite it.
"""
import json, re, sys

OFFSET = 22  # PDF page 25 is printed page 3
RANGES = [(25, 76), (79, 163), (167, 201), (219, 219), (301, 304)]
LIMIT = 760
ROMAN = 'ⅠⅡⅢⅣⅤⅥⅦ'

def strip_tabs(lines):
    """Right-hand pages carry a chapter thumb tab (제 / 1 / 장) that pdftotext appends to body lines."""
    tail = lambda pattern, line: re.search(r'(^|\s{2,})' + pattern + r'\s*$', line)
    out = list(lines)
    i = 0
    while i < len(out):
        if tail('제', out[i]):
            j = next((j for j in range(i + 1, min(i + 4, len(out))) if tail('[1-6]', out[j])), None)
            k = next((k for k in range(j + 1, min(j + 4, len(out))) if tail('장', out[k])), None) if j else None
            if k:
                out[i] = re.sub(r'(^|\s{2,})제\s*$', '', out[i])
                out[j] = re.sub(r'(^|\s{2,})[1-6]\s*$', '', out[j])
                out[k] = re.sub(r'(^|\s{2,})장\s*$', '', out[k])
                i = k
        i += 1
    return out

def main(source, target):
    pages = open(source, encoding='utf8').read().split('\f')
    chunks, chapter, section = [], '', ''
    for first, last in RANGES:
        for number in range(first, last + 1):
            lines = pages[number - 1].split('\n')
            lines = strip_tabs(lines)
            body = []
            for line in lines:
                text = re.sub(r'[ \t]{3,}', '  ', line.rstrip()).strip()
                found = re.match(r'^제(\d)장\s+(.+)$', text)
                if found:
                    chapter = re.sub(r'\s+', ' ', found.group(2)).replace('서 식', '서식').replace('부 록', '부록')
                    continue
                if text in ('가정위탁지원센터 업무 매뉴얼', '') and not body: continue
                if re.fullmatch(r'\d{1,3}', text): continue
                body.append(text)
            paragraphs, current = [], []
            for text in body + ['']:
                if text: current.append(text)
                elif current: paragraphs.append(current); current = []
            pieces, buffer = [], []
            size = lambda rows: sum(len(row) + 1 for row in rows)
            def flush():
                if buffer: pieces.append((section, '\n'.join(buffer))); buffer.clear()
            for paragraph in paragraphs:
                heading = re.match(r'^(?:(\d{2})|([%s])|부록\s+\d+)\s+(\S.{1,40})$' % ROMAN, paragraph[0])
                if heading and len(paragraph[0]) < 48:
                    flush()
                    section = re.sub(r'\s+', ' ', paragraph[0])
                for row in paragraph:
                    if size(buffer) + len(row) > LIMIT: flush()
                    buffer.append(row)
            flush()
            merged = []
            for name, text in pieces:
                if merged and (len(text) < 120 or len(merged[-1][1]) < 120) and len(merged[-1][1]) + len(text) < LIMIT + 200:
                    merged[-1] = (merged[-1][0] if len(merged[-1][1]) >= 120 else name, merged[-1][1] + '\n' + text)
                else: merged.append((name, text))
            for index, (name, text) in enumerate(merged, 1):
                if len(re.sub(r'\s', '', text)) < 60: continue
                chunks.append({'id': f'p{number - OFFSET}-{index}', 'page': number - OFFSET, 'chapter': chapter, 'section': name, 'text': text})
    json.dump(chunks, open(target, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(len(chunks), 'chunks', sum(len(c['text']) for c in chunks), 'chars')

main(*sys.argv[1:3])
