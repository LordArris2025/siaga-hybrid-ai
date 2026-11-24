#!/usr/bin/env python3
"""Regenerates samples/pack/images/*.png and samples/pack/*.pdf. All content is synthetic ILLUSTRATION, not real photos.
Needs: pip install pillow reportlab (and DejaVu fonts). Optional: the app does not need this script."""
import csv, glob, os, random
from PIL import Image, ImageDraw, ImageFont
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Image as RLImage, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle, KeepTogether
from reportlab.lib.styles import ParagraphStyle

ROOT = os.path.join(os.path.dirname(__file__), "..", "samples", "pack"); IMG = os.path.join(ROOT, "images")
W, H = 900, 560
fp = glob.glob("/usr/share/fonts/**/DejaVuSans.ttf", recursive=True)[0]; fb = fp.replace("DejaVuSans.ttf", "DejaVuSans-Bold.ttf")
pdfmetrics.registerFont(TTFont("S", fp)); pdfmetrics.registerFont(TTFont("SB", fb))
font = ImageFont.truetype(fp, 20)
random.seed(7)

def sky(d, top, bot):
    for y in range(H):
        t = y / H; d.line([(0, y), (W, y)], fill=tuple(int(top[i] * (1 - t) + bot[i] * t) for i in range(3)))

def label(d, text):
    d.rectangle([0, H - 36, W, H], fill=(20, 20, 20)); d.text((12, H - 30), text + "   |   ILLUSTRATION, synthetic", fill=(255, 255, 255), font=font)

def house(d, x, y, w, h, wall=(220, 200, 170)):
    d.rectangle([x, y, x + w, y + h], fill=wall, outline=(60, 50, 40), width=3)
    d.polygon([(x - 12, y), (x + w / 2, y - h * 0.55), (x + w + 12, y)], fill=(150, 70, 55), outline=(60, 30, 25))
    d.rectangle([x + w * .4, y + h * .45, x + w * .62, y + h], fill=(110, 80, 55))

def flood():
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im); sky(d, (120, 130, 150), (190, 195, 200))
    d.rectangle([0, 380, W, H], fill=(110, 140, 80))
    for x in (60, 330, 600):
        house(d, x, 250, 190, 130)
    d.rectangle([0, 340, W, H - 36], fill=(150, 110, 70))
    for y in range(350, H - 36, 18):
        for x in range(random.randint(0, 30), W, 60): d.arc([x, y, x + 40, y + 10], 0, 180, fill=(120, 85, 50), width=2)
    for px, py in ((120, 195), (160, 200), (395, 190)):  # people on roofs
        d.ellipse([px, py, px + 12, py + 12], fill=(30, 30, 30)); d.line([px + 6, py + 12, px + 6, py + 32], fill=(30, 30, 30), width=4)
    label(d, "Flooded village, people on rooftops"); im.save(os.path.join(IMG, "flood_village.png"))

def landslide():
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im); sky(d, (150, 170, 190), (210, 215, 220))
    d.polygon([(0, 300), (350, 120), (900, 330), (900, H), (0, H)], fill=(80, 120, 70))
    d.polygon([(300, 140), (470, 130), (640, 330), (700, 460), (360, 440), (400, 300)], fill=(130, 90, 55))
    for _ in range(40):
        x, y = random.randint(320, 680), random.randint(170, 440)
        d.ellipse([x, y, x + random.randint(6, 18), y + random.randint(6, 14)], fill=(95, 65, 40))
    house(d, 560, 400, 150, 90, wall=(215, 195, 165)); d.polygon([(540, 470), (730, 440), (730, 520), (520, 520)], fill=(130, 90, 55))
    for x in (60, 120, 200, 760, 820):
        d.rectangle([x, 250 + (x % 60), x + 10, 320 + (x % 60)], fill=(70, 45, 30)); d.ellipse([x - 25, 215 + (x % 60), x + 35, 275 + (x % 60)], fill=(40, 100, 50))
    label(d, "Landslide above a house"); im.save(os.path.join(IMG, "landslide_slope.png"))

def quake():
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im); sky(d, (170, 190, 210), (225, 225, 220))
    d.rectangle([0, 470, W, H], fill=(120, 120, 120))
    d.polygon([(300, 470), (310, 140), (560, 120), (570, 470)], fill=(200, 195, 185), outline=(70, 70, 70))
    for r in range(4):
        for c in range(3): d.rectangle([330 + c * 75, 165 + r * 75, 370 + c * 75, 205 + r * 75], fill=(90, 120, 150), outline=(50, 50, 50))
    pts = [(440, 120), (455, 190), (430, 260), (470, 330), (440, 410), (460, 470)]
    d.line(pts, fill=(30, 30, 30), width=5)
    for p, q in zip(pts, pts[1:]): d.line([(p[0] + 18, p[1] + 8), (q[0] + 26, q[1] - 4)], fill=(60, 60, 60), width=2)
    label(d, "Cracked building after tremor"); im.save(os.path.join(IMG, "quake_building.png"))

for f in (flood, landslide, quake): f()

B = ParagraphStyle("b", fontName="S", fontSize=9.5, leading=13); T = ParagraphStyle("t", fontName="SB", fontSize=15, leading=19)
Hh = ParagraphStyle("h", fontName="SB", fontSize=10.5, leading=14, spaceBefore=8); R = ParagraphStyle("r", fontName="S", fontSize=8, leading=10, textColor=colors.HexColor("#a33"))
NOTE = "SYNTHETIC TRAINING DATA for the Siaga prototype. Every name, ID number, phone number, event and image is fictional."

def img(name, w=300): return RLImage(os.path.join(IMG, name), width=w, height=w * H / W)
def esc(s): return s.replace("&", "&amp;")

def build(fn, title, story):
    SimpleDocTemplate(os.path.join(ROOT, fn), pagesize=A4, leftMargin=40, rightMargin=40, topMargin=40, bottomMargin=40, title=title).build(
        [Paragraph(title, T), Spacer(1, 3), Paragraph(NOTE, R), Spacer(1, 8)] + story)

def entry(num, time, text, image=None, cap=""):
    left = [Paragraph(f"<b>Entry {num}</b> · {time}", Hh), Paragraph(esc(text), B)]
    row = [[left, [img(image, 230), Paragraph(cap, R)] if image else ""]]
    t = Table(row, colWidths=[270, 240]); t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LINEBELOW", (0, 0), (-1, -1), 0.4, colors.grey)]))
    return KeepTogether([t, Spacer(1, 6)])

build("flood_incident_log_with_photos.pdf", "Flood incident log, Kuala Krai (sample)", [
    entry(1, "06:40", "Water is rising fast in Kampung Pahi, 12 people are trapped on the roof of a house, including a baby and an elderly woman. A boat is needed urgently. Photo sent by a patrol.", "flood_village.png", "Photo 1 (illustration)"),
    entry(2, "07:15", "Mr Roslan bin Ahmad (IC 750315-03-1234) is a dialysis patient in Taman Seri Murni and needs transport to hospital tomorrow morning. The flood has closed the road."),
    entry(3, "08:05", "No food or clean water at the relief centre in Dewan Orang Ramai, 80 people including children, the flood has not receded."),
    entry(4, "08:50", "Mrs Siti Aminah (tel 012-345 6789) is 8 months pregnant in Kampung Pahi and must be taken to a clinic. The water is knee-deep."),
    Paragraph("Tip: copy the text of an entry and paste it into Siaga's report box. Entries separated by a blank line are analysed one by one.", B)])
build("quake_and_landslide_report_with_photos.pdf", "Quake and landslide situation notes (sample)", [
    entry(1, "02:10", "A strong tremor was felt in Taman Bunga, 15 people are in a cracked building, one person has a head injury and has fainted.", "quake_building.png", "Photo 1 (illustration)"),
    entry(2, "03:30", "A house on Lorong Bukit Indah is half buried by a landslide, a child is still inside, the father can hear crying. Please hurry!", "landslide_slope.png", "Photo 2 (illustration)"),
    entry(3, "04:20", "A school on Jalan Damai has cracked walls after the earthquake, 40 students must be evacuated, no injuries.")])

rows = list(csv.reader(open(os.path.join(ROOT, "06_registry.csv"))))
tb = Table([[Paragraph(f"<b>{c}</b>", B) for c in rows[0]]] + [[Paragraph(esc(c), B) for c in r] for r in rows[1:]], colWidths=[150, 105, 100, 150])
tb.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), .4, colors.grey), ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e8eef5")), ("VALIGN", (0, 0), (-1, -1), "TOP")]))
build("shelter_register_sample.pdf", "Shelter register, Dewan Orang Ramai relief centre (sample)", [tb, Spacer(1, 8), Paragraph("Import the matching CSV (samples/pack/06_registry.csv) with 'Import CSV' on the Shelter register screen.", B)])
print("ok")
