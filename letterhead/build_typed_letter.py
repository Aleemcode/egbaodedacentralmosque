"""Typed appeal letter on the official letterhead: editable Word file + matching PDF and PNG.
   python3 letterhead/build_typed_letter.py            blank signature line -> output/
   python3 letterhead/build_typed_letter.py --signed   Chief Imam's signature, PDF and PNG only -> signed/ (never committed)
Figures and accounts come from campaign-data.json."""
import html as H
import json, os, re, subprocess, sys, uuid, zipfile
from pathlib import Path

from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt

from generate_docx import MOSQUE_BLUE, NAVY, STEEL, add_run, build

DIR = Path(__file__).resolve().parent
ROOT = DIR.parent
D = json.loads((ROOT / "campaign-data.json").read_text())
naira = lambda n: f"₦{n:,}"
NGN = next(b for b in D["bankAccounts"] if b["currency"] == "NGN")
GIVE, SITE = D["internationalGiving"]["url"], D["websiteUrl"]
OUT = DIR / "output" / "egba-odeda-central-mosque-appeal-letter-typed"

# Block kinds: p, li, bank. **bold**, [label](url).
SUBJECT = f"APPEAL FOR SADAQAH JARIYAH SUPPORT TOWARDS THE ₦{D['campaignTarget'] // 10**6} MILLION EGBA ODEDA CENTRAL MOSQUE COMPLEX"
BLOCKS = [
    ("p", "The Building and Fundraising Committee of **Egba Odeda Central Mosque** humbly writes to invite you to partner with us in a landmark Sadaqah Jariyah legacy along the Abeokuta–Ibadan Road, Orile Emere, Odeda LGA, Ogun State."),
    ("p", "We are constructing an integrated four-in-one Islamic complex comprising:"),
    ("li", "1.|**A Two-Storey Central Mosque** designed to serve thousands of worshippers with comfort and dignity;"),
    ("li", "2.|**A Multipurpose Hall** for Islamic lectures, community education, Nikah ceremonies, and youth mentorship;"),
    ("li", "3.|**A Dedicated Spiritual Washing Centre** ensuring dignified Islamic Janazah preparation for our community; and"),
    ("li", "4.|**Five Commercial Waqf Shops**, thoughtfully incorporated so ongoing rental income sustains the mosque's utilities and maintenance for future generations."),
    ("p", f"The committee's total funding target for the complete complex is **{naira(D['campaignTarget'])} (Five Hundred Million Naira)**. Through the generosity of early supporters, **{naira(D['amountReceived'])}** has been received so far, leaving a current shortfall of **{naira(D['campaignTarget'] - D['amountReceived'])}**."),
    ("p", f"The Prophet Muhammad (peace and blessings be upon him) assured us: **“{D['hadithQuote']}”** ({D['hadithSource']})."),
    ("p", "We respectfully appeal for your generous donation — whether as a lump-sum contribution or by sponsoring specific construction elements such as blocks (₦1,000/unit), cement (₦13,200/bag), reinforcement steel (₦1,350,000/ton), the 120m community borehole (₦2,500,000), or the 30,000L water tower (₦3,500,000). You can also give on behalf of parents and loved ones who have passed away. Alongside our du'a, sadaqah given for them is among the good that can still benefit them, and in shaa Allah its reward will reach them in their graves."),
    ("p", "**Official Project Bank Details — ZENITH BANK PLC:**"),
    ("li", f"•|Account Name: **{NGN['accountName']}**"),
    ("li", f"•|Naira (NGN) Account: **{NGN['accountNumber']}**"),
    ("li", f"•|Outside Nigeria, by card: **[LaunchGood]({GIVE})**, through the button on our website"),
    ("li", f"•|Online Portal & Material Calculator: **[{SITE}]({SITE})**"),
    ("p", f"For verification, site visits, or receipt acknowledgment, please contact **{D['contacts'][0]['display']}** or **{D['contacts'][1]['display']}**."),
    ("p", "May Allah (SWT) accept your wealth as an unending Sadaqah Jariyah, multiply your provisions, and bless your family abundantly."),
]
SALAAM = "Assalamu Alaikum Warahmatullahi Wabarakatuh,"
CLOSE = "Wassalamu Alaikum Warahmatullahi Wabarakatuh,"
SIGNER = "Chairman / Chief Imam"
FOR = "For: Building & Fundraising Committee, Egba Odeda Central Mosque"
SIZE = 9.5


def runs(p, text):
    for i, part in enumerate(re.split(r"\*\*", text)):
        for t in re.split(r"(\[[^\]]+\]\([^)]+\))", part):
            m = re.fullmatch(r"\[([^\]]+)\]\(([^)]+)\)", t)
            if m:
                r = add_run(p, m[1], size=SIZE, bold=bool(i % 2), color=MOSQUE_BLUE)
                link = OxmlElement("w:hyperlink")
                link.set(qn("r:id"), p.part.relate_to(m[2], RT.HYPERLINK, is_external=True))
                p._p.append(link)
                link.append(r._r)
            elif t:
                add_run(p, t, size=SIZE, bold=bool(i % 2))


def para(doc, before=0, after=5, keep=False):
    p = doc.add_paragraph()
    f = p.paragraph_format
    f.space_before, f.space_after, f.line_spacing, f.keep_with_next = Pt(before), Pt(after), 1.08, keep
    return p


def body(doc):
    p = para(doc, after=8)
    p.paragraph_format.tab_stops.add_tab_stop(Mm(118))
    add_run(p, "Our Ref: EOCM/BFC/________\tDate: ______________________", size=9, color=STEEL)
    add_run(para(doc, after=5), SALAAM, size=10, bold=True, color=MOSQUE_BLUE)
    add_run(para(doc, after=6), SUBJECT, size=10.5, bold=True)
    for i, (kind, text) in enumerate(BLOCKS):
        nxt = BLOCKS[i + 1][0] if i + 1 < len(BLOCKS) else "p"
        p = para(doc, after=2 if nxt == "li" else 5, keep=nxt == "li")
        if kind == "li":
            mark, text = text.split("|", 1)
            p.paragraph_format.left_indent, p.paragraph_format.first_line_indent = Mm(6), Mm(-6)
            p.paragraph_format.tab_stops.add_tab_stop(Mm(6))
            add_run(p, mark + "\t", size=SIZE)
        runs(p, text)
    add_run(para(doc, before=2, after=22, keep=True), CLOSE, size=SIZE)
    add_run(para(doc, after=2, keep=True), "_" * 36, size=SIZE, color=STEEL)
    add_run(para(doc, after=0, keep=True), SIGNER, size=SIZE, bold=True)
    add_run(para(doc, after=0), FOR, size=9, color=NAVY)


def embed_outfit(path):
    """Embed Outfit so the letter keeps its look on computers without the font (OFL allows this)."""
    with zipfile.ZipFile(path) as z:
        files = {n: z.read(n) for n in z.namelist()}
    tags, rels = "", ""
    for i, (tag, w) in enumerate([("embedRegular", 400), ("embedBold", 700)], 1):
        data = bytearray((DIR / "fonts" / f"Outfit-{'Bold' if w == 700 else 'Regular'}.ttf").read_bytes())
        guid = str(uuid.uuid5(uuid.NAMESPACE_URL, f"outfit-{w}")).upper()
        key = bytes.fromhex(guid.replace("-", ""))[::-1]
        for k in range(32):
            data[k] ^= key[k % 16]
        files[f"word/fonts/font{i}.odttf"] = bytes(data)
        tags += f'<w:{tag} r:id="rIdF{i}" w:fontKey="{{{guid}}}"/>'
        rels += f'<Relationship Id="rIdF{i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/font" Target="fonts/font{i}.odttf"/>'
    ft = files["word/fontTable.xml"].decode()
    root = re.search(r"<w:fonts[^>]*>", ft)[0]
    fixed = root if "xmlns:r=" in root else root[:-1] + ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    ft = ft.replace(root, fixed, 1).replace("</w:fonts>", f'<w:font w:name="Outfit"><w:altName w:val="Arial"/><w:charset w:val="00"/><w:family w:val="swiss"/><w:pitch w:val="variable"/>{tags}</w:font></w:fonts>')
    files["word/fontTable.xml"] = ft.encode()
    files["word/_rels/fontTable.xml.rels"] = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rels + "</Relationships>").encode()
    ct = files["[Content_Types].xml"].decode()
    files["[Content_Types].xml"] = re.sub(r"(<Types[^>]*>)", r'\1<Default Extension="odttf" ContentType="application/vnd.openxmlformats-officedocument.obfuscatedFont"/>', ct, count=1).encode()
    st = files["word/settings.xml"].decode()
    # Schema order: embedTrueTypeFonts comes after view/zoom/removePersonalInformation etc.
    anchor = re.search(r"<w:zoom[^>]*/>", st) or re.search(r"<w:settings[^>]*>", st)
    files["word/settings.xml"] = (st[: anchor.end()] + "<w:embedTrueTypeFonts/>" + st[anchor.end():]).encode()
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        for n, b in files.items():
            z.writestr(n, b)


def rich(t):
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", H.escape(t, quote=False))
    return re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2">\1</a>', t)


def pdf(out_base, signer=SIGNER, signature=None):
    css = """<style>.header{padding-top:7mm;padding-bottom:5mm}.ref-strip{padding-top:4.5mm}.ref-line{width:44mm}
.body-area{display:block;padding:4mm 18mm 2mm}.watermark{position:absolute;left:57mm;top:50mm}
.t{position:relative;font-size:9.9pt;line-height:1.39}.t p{margin-bottom:2.3mm}.t b{font-weight:600}.t a{color:#2E679E}
.t .s{color:#3A7BB9;font-weight:600}.t h1{font-size:11pt;line-height:1.35;font-weight:700;margin-bottom:2.6mm}
.t .li{display:grid;grid-template-columns:6mm 1fr;margin-bottom:1mm}.t .li.end{margin-bottom:2.3mm}
.sig{position:relative;width:72mm;border-top:1px solid #0F1D2B;margin-top:13mm;padding-top:1.2mm}.sig img{position:absolute;left:5mm;bottom:calc(100% - 1mm);width:38mm}.sig.on{margin-top:19mm}.sig+div{font-size:9.2pt}</style></head>"""
    out = ""
    for i, (k, t) in enumerate(BLOCKS):
        if k == "li":
            m, t = t.split("|", 1)
            end = BLOCKS[i + 1][0] != "li"
            out += f'<div class="li{" end" if end else ""}"><span>{m}</span><span>{rich(t)}</span></div>'
        else:
            out += f"<p>{rich(t)}</p>"
    mark = f'<img src="{signature.as_uri()}" alt="Signature">' if signature else ""
    cls = "sig on" if signature else "sig"
    letter = f'<div class="t"><p class="s">{SALAAM}</p><h1>{SUBJECT}</h1>{out}<div>{CLOSE}</div><div class="{cls}">{mark}<b>{signer}</b></div><div>{H.escape(FOR)}</div></div>'
    page = (DIR / "letterhead.html").read_text().replace("</head>", css, 1).replace("</main>", letter + "</main>", 1)
    page = re.sub(r"<title>.*?</title>", "<title>Appeal for Sadaqah Jariyah Support — Egba Odeda Central Mosque</title>", page)
    tmp = DIR / "typed-letter.tmp.html"
    tmp.write_text(page)
    chrome = os.environ.get("CHROME_PATH", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    subprocess.run([chrome, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=3000", f"--print-to-pdf={out_base}.pdf", tmp.as_uri()], check=True, capture_output=True)
    # 300 dpi image of the same page (poppler).
    subprocess.run(["pdftoppm", "-r", "300", "-singlefile", "-png", f"{out_base}.pdf", str(out_base)], check=True)
    tmp.unlink()


if __name__ == "__main__":
    if "--signed" in sys.argv:
        folder = DIR / "signed"
        pdf(folder / "egba-odeda-central-mosque-appeal-letter-signed", "Chief Imam", folder / "chief-imam-signature.png")
        sys.exit(print("Built signed PDF and PNG in", folder.name))
    build(f"{OUT}.docx", body)
    embed_outfit(f"{OUT}.docx")
    pdf(OUT)
    print("Built", OUT.name + ".{docx,pdf,png}")
