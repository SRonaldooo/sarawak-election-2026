# Sarawak Election 2026 — DUN Atlas

An interactive, browser-based atlas for exploring all 82 Sarawak state constituencies and the candidates recorded at nomination on 28 November 2026.

## Features

- Hover over a constituency to preview its nominees.
- Click a constituency to open its full candidate list.
- Search by constituency or candidate name.
- Filter by party and contested/uncontested status.
- Responsive layout for desktop and mobile.

## Data and methodology

- Candidate roster: Bernama / SPR nomination dashboard, as captured after nominations closed on 28 November 2026.
- Boundary layer: Sarawak 2015 DUN delimitation dataset (82 constituencies).
- The map is a nomination snapshot, not an election result. A seat with one GPS nominee is labelled returned unopposed.
- Boundary geometries are indicative and should not be treated as cadastral survey lines.

The site entry point is `index.html`. The full atlas is stored as a gzip-compressed Base64 payload in `atlas.gz.b64`; the landing page expands it in the browser. This keeps the repository simple while preserving a single-file atlas.

## Run locally

Open `index.html` through a local HTTP server (for example, VS Code Live Server or `python -m http.server`). The site needs an internet connection for Leaflet, map tiles, and the external GeoJSON boundary source. The basemap uses the standard OpenStreetMap raster tile service and displays visible attribution; please keep usage to normal interactive viewing (no bulk downloads or prefetching).

## Enable GitHub Pages

In the repository, open **Settings → Pages**. Under **Build and deployment**, select **Deploy from a branch**, choose **main** and **/(root)**, then save.

## Sources

- [Bernama / SPR candidate dashboard](https://election.bernama.com/prn/sarawak/2026/penamaan/?detail=candidates&lang=en)
- [2015 DUN boundary dataset](https://electiondata.my/data-catalogue/sarawak-2015-dun/)
- [2026 proposed redelineation dataset](https://electiondata.my/data-catalogue/sarawak-2026-dun/)
- [Tindak Malaysia election map notes](https://www.tindakmalaysia.org/sarawak-election-site)
- [SPR list of Sarawak DUN seats](https://spr.gov.my/wp-content/uploads/2026/11/LAMPIRAN-D_SENARAI-PARLIMEN-DUN-SARAWAK.pdf)
