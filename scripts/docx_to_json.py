"""Test savollari .docx faylini src/questions.json ga aylantiradi.

Format (docx ichida):
    Savol matni
    ====
    #To'g'ri javob
    ====
    Noto'g'ri javob
    ...
    ++++

src/questions.json fan nomi bo'yicha kalitlangan: { "<Fan nomi>": [savollar...] }.
Yangi fan qo'shilganda mavjud fanlar saqlanib qoladi, faqat ko'rsatilgan fan kaliti
yoziladi/yangilanadi.

Ishlatish:  python3 scripts/docx_to_json.py savollar.docx "Fan nomi"
"""
import html
import json
import re
import sys
import zipfile
from pathlib import Path


def docx_lines(path):
    xml = zipfile.ZipFile(path).read("word/document.xml").decode("utf8")
    for p in re.findall(r"<w:p[ >].*?</w:p>", xml, flags=re.S):
        yield html.unescape("".join(re.findall(r"<w:t(?:\s[^>]*)?>(.*?)</w:t>", p, flags=re.S)))


def parse(path):
    text = "\n".join(docx_lines(path))
    # Titul sahifasini tashlab yuborish: birinchi "====" dan oldingi qatorgacha
    first = text.find("====")
    text = text[text.rfind("\n", 0, text.rfind("\n", 0, first)) + 1:]

    questions = []
    for block in re.split(r"\n\s*\+{3,}\s*\n?", text):
        parts = [re.sub(r"\s+", " ", p).strip() for p in re.split(r"\n?\s*={3,}\s*\n?", block)]
        parts = [p for p in parts if p]
        if not parts:
            continue
        options = [{"t": p.lstrip("#").strip(), "c": p.startswith("#")} for p in parts[1:]]
        correct = sum(o["c"] for o in options)
        if len(options) < 2 or correct != 1:
            raise SystemExit(f"Xato savol #{len(questions) + 1}: {parts[0][:80]!r} "
                             f"({len(options)} variant, {correct} to'g'ri)")
        questions.append({"id": len(questions) + 1, "q": parts[0], "o": options})
    return questions


if __name__ == "__main__":
    if len(sys.argv) < 3:
        raise SystemExit("Ishlatish: python3 scripts/docx_to_json.py savollar.docx \"Fan nomi\"")

    docx_path, subject = sys.argv[1], sys.argv[2]
    qs = parse(docx_path)

    out = Path(__file__).resolve().parent.parent / "src" / "questions.json"
    bySubject = json.loads(out.read_text(encoding="utf8")) if out.exists() else {}
    bySubject[subject] = qs
    out.write_text(json.dumps(bySubject, ensure_ascii=False, indent=1), encoding="utf8")
    print(f"{len(qs)} ta savol -> {out} [\"{subject}\"]")
