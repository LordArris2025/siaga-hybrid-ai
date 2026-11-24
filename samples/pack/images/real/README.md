# Real photos (add only photos you are allowed to use)

Put real flood / landslide / quake photos in this folder, and for EACH one add a row to `DATA_SOURCES.md`
(file, title, author, source URL, licence, date accessed). A photo without a row must not be committed.

Allowed: public domain or CC0, or CC BY / CC BY-SA with the required credit (Wikimedia Commons file pages show the licence;
US-government agencies such as USGS, FEMA and NOAA publish many public-domain disaster photos).
Not allowed: news-agency or newspaper photos (The Star, NurPhoto, Getty and similar), photos from social media or WhatsApp,
and anything whose licence you cannot see.
Privacy: choose landscapes and damage, not identifiable faces, number plates or house numbers.
The app does not read images today; these photos are for the demo video and the Devpost gallery.

## USGS public-domain candidates (already in credits.json)
Save the photos here with these base names (.jpg or .png): `landslide_usgs_castaic`, `flood_usgs_souris`, `flood_usgs_kennebunk`, `quake_usgs_longbeach`.
Then run `python3 scripts/make_real_photo_pdf.py` to build `samples/pack/reports_with_real_photos.pdf` and `ATTRIBUTION.md`.
