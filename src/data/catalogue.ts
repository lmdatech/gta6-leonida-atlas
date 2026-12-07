import type {
  Category,
  PersonalMarker,
  Place,
  SafeInfo,
} from "../domain/types";
import { getLocalStreetPlaces } from "../features/street-leonida/page-data";
import {
  GTADB_LICENSE,
  GTADB_PREFERRED_SOURCE,
  GTADB_REVISION,
  classifyGtadbUncertaintyReasons,
  normalizeGtadbCatalogue,
  type GtadbLandmark,
} from "../features/street-leonida/gtadb";

function categoryFor(tags: readonly string[]): Category {
  if (tags.some((tag) => ["natural", "agriculture"].includes(tag)))
    return "nature";
  if (
    tags.some((tag) =>
      ["transportation", "infrastructure", "infr"].includes(tag),
    )
  )
    return "transport";
  if (
    tags.some((tag) =>
      [
        "hotel",
        "restaurant",
        "retail",
        "service",
        "office",
        "industrial",
      ].includes(tag),
    )
  )
    return "business";
  return "landmark";
}

function landmarkToPlace(landmark: GtadbLandmark): Place {
  const reasons = classifyGtadbUncertaintyReasons(
    landmark.inGameAddress,
    landmark.tags,
  );
  const uncertain = reasons.length > 0;
  return {
    id: landmark.id,
    title:
      landmark.inGameAddress.trim() ||
      `Unnamed community place (${landmark.id})`,
    description: [
      landmark.inGameCoordinates
        ? "Approximate community-mapped position."
        : "No game position supplied; this record is searchable only.",
      uncertain
        ? `Source uncertainty: ${reasons.join(", ").replaceAll("-", " ")}.`
        : "",
      landmark.realWorldAddress
        ? `Real-world reference (analogue only): ${landmark.realWorldAddress}`
        : "",
    ]
      .filter(Boolean)
      .join(" "),
    category: categoryFor(landmark.tags),
    position: landmark.inGameCoordinates
      ? { x: landmark.inGameCoordinates[0], y: landmark.inGameCoordinates[1] }
      : null,
    layerId: uncertain ? "uncertain" : "community",
    tags: [...landmark.tags],
    region: landmark.inGameAddress.split(",").slice(1).join(",").trim(),
    source: {
      title: `GTADB / Map GTA · revision ${GTADB_REVISION.slice(0, 7)}`,
      url: GTADB_PREFERRED_SOURCE,
      license: GTADB_LICENSE,
    },
    evidence: uncertain ? "uncertain" : "approximate",
  };
}

/** Parse bundled source data through the existing strict evidence/coordinate normalizer. */
export function catalogueFromSnapshot(input: unknown): Place[] {
  if (
    !input ||
    typeof input !== "object" ||
    !("landmarks" in input) ||
    !Array.isArray(input.landmarks)
  ) {
    throw new Error("The bundled community catalogue is invalid.");
  }
  const tuples: Record<string, unknown> = {};
  for (const candidate of input.landmarks) {
    if (
      !candidate ||
      typeof candidate !== "object" ||
      typeof candidate.id !== "string" ||
      !/^L\d+$/.test(candidate.id)
    ) {
      throw new Error("The community catalogue contains an invalid record.");
    }
    if (Object.hasOwn(tuples, candidate.id))
      throw new Error(`Duplicate community record: ${candidate.id}`);
    tuples[candidate.id] = [
      candidate.inGameAddress,
      candidate.inGameCoordinates === null ? [] : candidate.inGameCoordinates,
      candidate.inGamePhotoSize === null ? [] : candidate.inGamePhotoSize,
      candidate.realWorldAddress,
      candidate.realWorldCoordinates === null
        ? []
        : candidate.realWorldCoordinates,
      candidate.realWorldPhotoSize === null ? [] : candidate.realWorldPhotoSize,
      candidate.tags,
      candidate.color,
      candidate.editedAt,
    ];
  }
  const regions: Place[] = getLocalStreetPlaces().items.map((region) => ({
    id: `region:${region.slug}`,
    title: region.name,
    description: region.description ?? "",
    category: "region",
    position: region.position
      ? { x: region.position.x, y: region.position.y }
      : null,
    layerId: "regions",
    tags: [...region.labels],
    region: region.name,
    source: {
      title: region.source?.title ?? "Rockstar Games",
      url: region.source?.url ?? "",
      license: "Official name; GTADB position CC BY 4.0",
    },
    evidence: "approximate",
  }));
  return [...regions, ...normalizeGtadbCatalogue(tuples).map(landmarkToPlace)];
}

const SAFES_SOURCE = {
  title: "GTA6SafeCode · commit bd1ba66",
  url: "https://gta6safecode.com/",
  license: "CC BY 4.0",
} as const;

/** Parse the pinned GTA6SafeCode snapshot. Positions are approximate; null stays searchable only. */
export function safesFromSnapshot(input: unknown): Place[] {
  if (
    !input ||
    typeof input !== "object" ||
    !("safes" in input) ||
    !Array.isArray(input.safes)
  )
    throw new Error("The bundled safe-code dataset is invalid.");
  const seen = new Set<string>();
  return input.safes.map((raw: Record<string, unknown>) => {
    const slug = raw.slug;
    const coordinates = raw.inGameCoordinates as {
      x?: unknown;
      y?: unknown;
    } | null;
    if (
      typeof slug !== "string" ||
      !/^[a-z0-9-]+$/.test(slug) ||
      seen.has(slug)
    )
      throw new Error(
        "The safe-code dataset contains an invalid or duplicate record.",
      );
    seen.add(slug);
    if (
      typeof raw.name !== "string" ||
      typeof raw.code !== "string" ||
      !["safe", "door", "password"].includes(raw.kind as string) ||
      !["verified", "reported", "conflicting"].includes(raw.status as string) ||
      (coordinates !== null &&
        !(Number.isFinite(coordinates?.x) && Number.isFinite(coordinates?.y)))
    )
      throw new Error(`Invalid safe-code record: ${slug}`);
    const kind = raw.kind as SafeInfo["kind"];
    const region = typeof raw.region === "string" ? raw.region : "";
    return {
      id: `safe:${slug}`,
      title: raw.name,
      description: typeof raw.where === "string" ? raw.where : "",
      category: "landmark",
      position: coordinates
        ? { x: coordinates.x as number, y: coordinates.y as number }
        : null,
      layerId: "safes",
      tags: [
        kind === "safe"
          ? "safe code"
          : kind === "door"
            ? "door code"
            : "password",
        raw.status as string,
      ],
      region,
      source: {
        ...SAFES_SOURCE,
        url:
          typeof raw.url === "string" &&
          raw.url.startsWith("https://gta6safecode.com/")
            ? raw.url
            : SAFES_SOURCE.url,
      },
      evidence: "approximate",
      safe: {
        code: raw.code,
        altCodes: Array.isArray(raw.altCodes) ? raw.altCodes.map(String) : [],
        kind,
        status: raw.status as SafeInfo["status"],
        where: typeof raw.where === "string" ? raw.where : "",
        clue: typeof raw.clue === "string" ? raw.clue : "",
      },
    } satisfies Place;
  });
}

let catalogueRequest: Promise<Place[]> | undefined;

/** The snapshot is local, same-origin and base-path aware; failures remain actionable to callers. */
export function loadCatalogue(): Promise<Place[]> {
  if (!catalogueRequest) {
    const base = import.meta.env.BASE_URL ?? "/";
    const root = base.endsWith("/") ? base : `${base}/`;
    // The safe-code layer is optional: its failure must not hide the main catalogue.
    const safes = fetch(`${root}assets/street-leonida/maps/safes-bd1ba66.json`)
      .then(async (response) =>
        response.ok ? safesFromSnapshot(await response.json()) : [],
      )
      .catch((): Place[] => []);
    catalogueRequest = fetch(
      `${root}assets/street-leonida/maps/gtadb-landmarks-7c64dae.json`,
    )
      .then(async (response) => {
        if (!response.ok)
          throw new Error(
            `Could not load the community catalogue (${response.status}).`,
          );
        return [
          ...catalogueFromSnapshot(await response.json()),
          ...(await safes),
        ];
      })
      .catch((error: unknown) => {
        catalogueRequest = undefined;
        throw error;
      });
  }
  return catalogueRequest;
}

export function markerToPlace(marker: PersonalMarker): Place {
  return {
    id: marker.id,
    title: marker.title,
    description: marker.description,
    category: marker.category,
    position: marker.position,
    layerId: "personal",
    tags: [marker.icon],
    region: "My markers",
    source: { title: "Your local atlas", url: "" },
    evidence: "personal",
  };
}
