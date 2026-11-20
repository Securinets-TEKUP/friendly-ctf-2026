#!/usr/bin/env python3
"""Takes a real excerpt of the Warren Commission Report, appends a
'leaked addendum' page, then locks it with a weak password."""
from reportlab.pdfgen import canvas
from pypdf import PdfReader, PdfWriter
import pikepdf

SOURCE = "original.pdf"
EXCERPT_PAGES = 20          # front matter + start of Chapter 1
PASSWORD = "trustno1"
FLAG = "Securinets{weak_link_found}"

c = canvas.Canvas("/tmp/flagpage.pdf")
c.drawString(100, 700, "ADDENDUM - NOT FOR RELEASE")
c.drawString(100, 680, "Re-sealed in a hurry. Use a real password next time.")
c.drawString(100, 650, FLAG)
c.save()

reader = PdfReader(SOURCE)
writer = PdfWriter()
for page in reader.pages[:EXCERPT_PAGES]:
    writer.add_page(page)
for page in PdfReader("/tmp/flagpage.pdf").pages:
    writer.add_page(page)
with open("/tmp/merged.pdf", "wb") as f:
    writer.write(f)

pdf = pikepdf.open("/tmp/merged.pdf")
enc = pikepdf.Encryption(user=PASSWORD, owner=PASSWORD + "_owner", R=3, aes=False, metadata=False)
pdf.save("handout/locked.pdf", encryption=enc)
print("wrote handout/locked.pdf, password:", PASSWORD)
