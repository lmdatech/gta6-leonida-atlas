# Methodology

GTA6 Leonida Atlas separates visual references, community-estimated data and local reconstruction.

## Source hierarchy

1. Rockstar Games official GTA VI media can support official visual identity or existence.
2. GTADB / Map GTA community reconstruction data can support approximate placement and catalogue entries.
3. Florida/Miami references are secondary atmosphere analogues only and are not treated as GTA VI truth.

## Map treatment

The public basemap is a generalized, recolored presentation derived from pinned GTADB / Map GTA community source material. It is not an official Rockstar map.

The landmark catalogue and basemap have separate pins. The November 29, 2026
landmark refresh uses GTADB commit `b1dcf103283475a78c4eabff15eb7718c4d3e0bc` and keeps
all 3,431 previous identifiers. It adds 1,635 records, with 4,976 positioned and
90 unpositioned records in total. The Yanis v16 raster keeps its original pin,
coordinate frame and provenance. Existing saved places still refer to the same
IDs. A public map position may move when the source record changes.

The app keeps the established GTADB-derived coordinate frame aligned between the 2D map and the 3D explorer.

## Uncertainty labels

- `APPROXIMATE`: transformed, generalized or reconstructed placement.
- `UNKNOWN`: no mapped source coverage, unknown name or source-flagged uncertainty.
- `SUPPORTED`: community-estimated placement with usable source context.
- `CONFIRMED`: reserved for official visual identity or existence when supported by Rockstar media.

Unknown or low-evidence areas may be visually integrated so the interface feels complete, but they must not be presented as confirmed geography, roads or landmarks.

