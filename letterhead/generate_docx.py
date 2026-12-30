import os
from docx import Document
from docx.shared import Mm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)
LOGO_PNG = os.path.join(ROOT_DIR, "assets", "logo", "logo-horizontal-primary.png")
OUT_DOCX = os.path.join(BASE_DIR, "Egba-Odeda-Central-Mosque-Letterhead.docx")

NAVY = RGBColor(0x0F, 0x1D, 0x2B)
MOSQUE_BLUE = RGBColor(0x3A, 0x7B, 0xB9)
STEEL = RGBColor(0x4D, 0x73, 0x98)
SAND = RGBColor(0xED, 0xB8, 0x93)


def set_cell_margins(cell, top=60, bottom=60, left=80, right=80):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for m, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{m}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def remove_table_borders(table):
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        '<w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/>'
        '<w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/>'
        "</w:tblBorders>"
    )
    tblPr.append(borders)


def set_cell_bottom_border(cell, color_hex="3A7BB9", sz="12"):
    tcPr = cell._tc.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color_hex}"/>'
        "</w:tcBorders>"
    )
    tcPr.append(borders)


def set_cell_top_border(cell, color_hex="EDB893", sz="12"):
    tcPr = cell._tc.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color_hex}"/>'
        "</w:tcBorders>"
    )
    tcPr.append(borders)


def set_cell_shading(cell, color_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{color_hex}"/>')
    tcPr.append(shading)


def add_run(p, text, size=10, bold=False, italic=False, color=NAVY, font_name="Outfit"):
    r = p.add_run(text)
    r.font.name = font_name
    r.font.size = Pt(size)
    r.bold = bold
    r.italic = italic
    r.font.color.rgb = color
    return r


def placeholder_body(doc):
    # BODY PLACEHOLDER AREA (Editable)
    ref_p = doc.add_paragraph()
    ref_p.paragraph_format.space_before = Pt(4)
    ref_p.paragraph_format.space_after = Pt(14)
    add_run(ref_p, "Our Ref: EOCM/BFC/_______", size=9.5, color=STEEL)
    add_run(ref_p, "                                                              ", size=9.5)
    add_run(ref_p, "Date: ________________________", size=9.5, color=STEEL)

    sal = doc.add_paragraph()
    sal.paragraph_format.space_after = Pt(10)
    add_run(sal, "Assalamu Alaikum Warahmatullahi Wabarakatuh,", size=10.5, bold=True, color=MOSQUE_BLUE)

    subj = doc.add_paragraph()
    subj.paragraph_format.space_after = Pt(10)
    add_run(subj, "RE: [INSERT LETTER SUBJECT / APPEAL HEADING HERE]", size=11, bold=True, color=NAVY)

    body = doc.add_paragraph()
    body.paragraph_format.line_spacing = 1.4
    body.paragraph_format.space_after = Pt(14)
    add_run(
        body,
        "[Replace this placeholder block with your letter text. Ready-to-use formal appeal copy is available in strategy/copy-and-outreach-kit.md.]",
        size=10.5,
        italic=True,
        color=STEEL,
    )

    sig = doc.add_paragraph()
    sig.paragraph_format.space_before = Pt(18)
    add_run(sig, "Wassalamu Alaikum Warahmatullahi Wabarakatuh,\n\n", size=10.5, color=NAVY)
    add_run(sig, "____________________________________\n", size=10.5, color=STEEL)
    add_run(sig, "For: Building & Fundraising Committee, Egba Odeda Central Mosque", size=10, bold=True, color=MOSQUE_BLUE)


def build(out=OUT_DOCX, write_body=placeholder_body):
    doc = Document()

    section = doc.sections[0]
    section.page_width = Mm(210)
    section.page_height = Mm(297)
    section.top_margin = Mm(42)
    section.bottom_margin = Mm(32)
    section.left_margin = Mm(18)
    section.right_margin = Mm(18)
    section.header_distance = Mm(10)
    section.footer_distance = Mm(10)

    normal = doc.styles["Normal"]
    normal.font.name = "Outfit"
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = NAVY

    # HEADER
    header = section.header
    for p in list(header.paragraphs):
        p.text = ""
    htbl = header.add_table(rows=1, cols=2, width=Mm(174))
    htbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(htbl)

    c_logo = htbl.cell(0, 0)
    c_meta = htbl.cell(0, 1)
    c_logo.width = Mm(68)
    c_meta.width = Mm(106)
    c_logo.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    c_meta.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    set_cell_margins(c_logo, top=0, bottom=100, left=0, right=60)
    set_cell_margins(c_meta, top=0, bottom=100, left=60, right=0)
    set_cell_bottom_border(c_logo, "3A7BB9", "16")
    set_cell_bottom_border(c_meta, "EDB893", "16")

    lp = c_logo.paragraphs[0]
    lp.paragraph_format.space_after = Pt(0)
    lp.add_run().add_picture(LOGO_PNG, width=Mm(58))

    mp = c_meta.paragraphs[0]
    mp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    mp.paragraph_format.space_after = Pt(2)
    add_run(mp, "BUILDING & FUNDRAISING COMMITTEE", size=9.5, bold=True, color=MOSQUE_BLUE)

    mp2 = c_meta.add_paragraph()
    mp2.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    mp2.paragraph_format.space_after = Pt(2)
    add_run(
        mp2,
        "Central Mosque · Multipurpose Hall · Waqf Shops · Spiritual Washing Centre",
        size=8,
        color=STEEL,
    )

    mp3 = c_meta.add_paragraph()
    mp3.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    mp3.paragraph_format.space_after = Pt(0)
    add_run(
        mp3,
        "Along Abeokuta–Ibadan Road, Orile Emere, Odeda LGA, Ogun State",
        size=8,
        bold=True,
        color=NAVY,
    )

    write_body(doc)

    # FOOTER
    footer = section.footer
    for p in list(footer.paragraphs):
        p.text = ""
    ftbl = footer.add_table(rows=1, cols=2, width=Mm(174))
    ftbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(ftbl)

    f_left = ftbl.cell(0, 0)
    f_right = ftbl.cell(0, 1)
    f_left.width = Mm(84)
    f_right.width = Mm(90)
    set_cell_shading(f_left, "FAF9F5")
    set_cell_shading(f_right, "FAF9F5")
    set_cell_top_border(f_left, "EDB893", "12")
    set_cell_top_border(f_right, "EDB893", "12")
    set_cell_margins(f_left, top=90, bottom=90, left=100, right=60)
    set_cell_margins(f_right, top=90, bottom=90, left=60, right=100)

    fl1 = f_left.paragraphs[0]
    fl1.paragraph_format.space_after = Pt(1.5)
    add_run(fl1, "Inquiries & Confirmation: ", size=8, bold=True, color=MOSQUE_BLUE)
    add_run(fl1, "08039177669 | 08035718301", size=8, color=NAVY)

    fl2 = f_left.add_paragraph()
    fl2.paragraph_format.space_after = Pt(0)
    add_run(fl2, "Campaign Portal: ", size=8, bold=True, color=MOSQUE_BLUE)
    add_run(fl2, "https://egbaodedacentralmosque.org", size=8, color=NAVY)

    fr1 = f_right.paragraphs[0]
    fr1.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    fr1.paragraph_format.space_after = Pt(1.5)
    add_run(fr1, "ZENITH BANK PLC", size=8, bold=True, color=MOSQUE_BLUE)
    add_run(fr1, " — EGBA ODEDA CENTRAL MOSQUE PROJECT", size=8, color=NAVY)

    fr2 = f_right.add_paragraph()
    fr2.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    fr2.paragraph_format.space_after = Pt(0)
    add_run(fr2, "NGN: 1312913910  |  Abroad: LaunchGood (website)  |  Target: ₦500M", size=8, bold=True, color=NAVY)

    doc.save(out)
    print(f"Generated DOCX letterhead: {out}")


if __name__ == "__main__":
    build()
