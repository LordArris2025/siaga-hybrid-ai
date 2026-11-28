# Sample pack (all synthetic, all in English)

Every name, ID number, phone number and event here is invented; no real person appears. Any ID or phone number that happens to match someone is a coincidence. Some place names (for example Kelantan, Kampung and Taman names) are real or realistic localities used only as settings, and none of the described events happened. The images in `images/*.png` are drawn illustrations. The only real photographs are four public-domain USGS photos of landscapes and damage, with no identifiable people (credits in `images/real/ATTRIBUTION.md` and `DATA_SOURCES.md`).

| File | Use | What to look for |
|---|---|---|
| `01_flood_kelantan.txt` | 15 flood reports | Reports with babies/elderly/trapped people reach urgency 4 to 5; "water at ankle level, no need to move" stays low |
| `02_landslide.txt` | 8 landslide reports | A buried child scores 4 or 5; a small blocked road with no injuries stays low |
| `03_quake.txt` | 8 earthquake reports | Gas leak and trapped elderly rank high; "felt a tremor, no damage" stays low |
| `04_hard_cases.txt` | 12 hard cases | SMS-style spelling, one-word reports, uncertain counts, a prompt-injection attempt (it must not change urgency), a fake/test report (known weakness: not detected as a test) |
| `05_pii_stress.txt` | 8 privacy stress cases | Open **Sitrep & Wire**: no name, ID, phone, e-mail, card number or house-number address may remain. Area names (Taman, Kampung) are kept on purpose |
| `06_registry.csv` | 12 fictional evacuees | Shelter register → **Import CSV**; their names are then masked in every report |
| `flood_incident_log_with_photos.pdf`, `quake_and_landslide_report_with_photos.pdf` | Realistic incident logs with illustrations | Copy the text of an entry and paste it in. The app does not read images or PDFs yet |
| `shelter_register_sample.pdf` | The registry as a printed table | Same data as `06_registry.csv` |
| `images/*.png` | Three drawn scenes | Reserved for a future "attach a photo" feature; not used by the app today |
| `reports_with_real_photos.pdf` | Fictional reports next to 4 real public-domain USGS photos | Paste report text in; photos are illustrative only (see `images/real/ATTRIBUTION.md`) |

Quick test: paste a whole `.txt` file into **Reports** (reports are separated by a blank line) and press **Analyse & save**, or use **Import .txt**.
`scripts/make_samples.py` regenerates the images and PDFs.
