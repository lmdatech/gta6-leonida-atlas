import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { safesFromSnapshot } from "../../src/data/catalogue";
import { filterPlaces } from "../../src/domain/filter";

const snapshot = JSON.parse(
  readFileSync(
    new URL(
      "../../public/assets/street-leonida/maps/safes-51455d5.json",
      import.meta.url,
    ),
    "utf8",
  ),
);

describe("pinned safe-code layer", () => {
  const places = safesFromSnapshot(snapshot);
  it("keeps all 113 records, 100 positioned, with unique ids and CC BY attribution", () => {
    expect(places).toHaveLength(113);
    expect(places.filter((p) => p.position)).toHaveLength(100);
    expect(new Set(places.map((p) => p.id)).size).toBe(113);
    expect(
      places.every(
        (p) => p.layerId === "safes" && p.source.license === "CC BY 4.0",
      ),
    ).toBe(true);
    expect(
      places.every((p) => p.source.url.startsWith("https://gta6safecode.com/")),
    ).toBe(true);
  });
  it("never exposes codes or clues through searchable fields", () => {
    const kingpin = places.find((p) => p.id === "safe:kingpin-bowling")!;
    expect(kingpin.safe?.code).toBe("0300");
    const searchable = JSON.stringify([
      kingpin.title,
      kingpin.description,
      kingpin.tags,
      kingpin.region,
    ]);
    expect(searchable).not.toContain("0300");
    expect(
      filterPlaces(
        places,
        {
          query: "0300",
          category: "all",
          favoritesOnly: false,
          personalOnly: false,
          evidence: "all",
          collectionId: null,
        },
        [],
        [],
        [],
      ),
    ).toHaveLength(0);
  });
  it("rejects malformed or duplicate records", () => {
    expect(() => safesFromSnapshot({ safes: null })).toThrow();
    const first = snapshot.safes[0];
    expect(() => safesFromSnapshot({ safes: [first, first] })).toThrow(
      /duplicate/i,
    );
    expect(() =>
      safesFromSnapshot({ safes: [{ ...first, status: "maybe" }] }),
    ).toThrow();
  });
});
