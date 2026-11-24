# Data sources
v15 uses **no third-party datasets**; the only third-party material is four public-domain USGS photos (table below), used for illustration only. All reports and registers in `samples/` and `eval/` were written for this project and are fictional. A knowledge pack of public safety guidance, if added, will list every source with URL, access date and license here before release.

## Real photos
Four real photographs are committed in `samples/pack/images/real/`. Photos saved in `samples/pack/images/real/` must be listed in `credits.json`; `scripts/make_real_photo_pdf.py` then writes `samples/pack/images/real/ATTRIBUTION.md` (author, source URL, licence, date) for the photos actually present. Candidate public-domain USGS photos (licence checked on each USGS page on 2026-11-23): see `credits.json`. A photo with no attribution row must not be committed. Summary table:

| File | Title | Author | Source URL | Licence | Accessed |
|---|---|---|---|---|---|
| landslide_usgs_castaic.jpg | Shallow landslides above Interstate 5 near Castaic, California (January 2005) | Jonathan Godt, USGS Landslide Hazards Program | https://www.usgs.gov/media/images/ls-rainfall-induced-landslides | Public Domain (as stated on the USGS page) | 2026-11-23 |
| flood_usgs_souris.jpg | Souris River flooding land in North Dakota (2011) | Joel M. Galloway, USGS Dakota Water Science Center | https://www.usgs.gov/media/images/souris-river-flooding-0 | Public Domain (as stated on the USGS page) | 2026-11-23 |
| flood_usgs_kennebunk.jpg | Flooding on the Kennebunk River, Maine (February 2010) | Nicholas Stasulis, USGS New England Water Science Center | https://www.usgs.gov/media/images/flooding-kennebunk-river | Public Domain (as stated on the USGS page) | 2026-11-23 |
| quake_usgs_longbeach.jpg | Long Beach earthquake: damaged building (1933) | Griffin Family, via USGS | https://www.usgs.gov/media/images/long-beach-earthquake-damaged-building | Public Domain (as stated on the USGS page) | 2026-11-23 |
