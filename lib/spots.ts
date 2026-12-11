import type { Row } from "@libsql/client";
import type { CalisthenicsSpot } from "@/data/calisthenics-spots.types";

export interface Bounds {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
}

export type SpotPointTuple = [id: number, lat: number, lon: number];

function safeJsonParse<T>(value: unknown): T | undefined {
  if (!value) return undefined;
  try {
    return JSON.parse(String(value)) as T;
  } catch {
    return undefined;
  }
}

function cleanList(values: string[] | undefined): string[] | undefined {
  const cleaned = values?.map((v) => v.trim()).filter(Boolean);
  return cleaned && cleaned.length > 0 ? cleaned : undefined;
}

function isServableImage(url: string): boolean {
  return /^https:\/\/[^/]+\.r2\.dev\//.test(url);
}

const SCRAPE_JUNK_MARKER = "Sign inCreate account";

export function rowToSpot(row: Row): CalisthenicsSpot {
  const description = row.description ? String(row.description) : undefined;
  const scrapeFailed = !!description?.includes(SCRAPE_JUNK_MARKER);
  return {
    id: Number(row.id),
    title: String(row.title),
    name: row.name ? String(row.name) : null,
    lat: row.lat !== null ? Number(row.lat) : undefined,
    lon: row.lon !== null ? Number(row.lon) : undefined,
    address: row.address ? String(row.address) : undefined,
    details: {
      equipment: scrapeFailed ? undefined : cleanList(safeJsonParse<string[]>(row.equipment)),
      disciplines: scrapeFailed ? undefined : cleanList(safeJsonParse<string[]>(row.disciplines)),
      description: scrapeFailed ? undefined : description,
      features: row.features_type ? { type: String(row.features_type) } : undefined,
      images: cleanList(safeJsonParse<string[]>(row.images))?.filter(isServableImage),
      rating: row.rating !== null ? Number(row.rating) : undefined,
    },
  };
}

export function boundsSql(bounds: Bounds): { sql: string; args: number[] } {
  const { minLat, maxLat, minLon, maxLon } = bounds;
  if (minLon <= maxLon) {
    return {
      sql: "lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?",
      args: [minLat, maxLat, minLon, maxLon],
    };
  }
  return {
    sql: "lat BETWEEN ? AND ? AND (lon >= ? OR lon <= ?)",
    args: [minLat, maxLat, minLon, maxLon],
  };
}

export function isInBounds(lat: number, lon: number, bounds: Bounds): boolean {
  if (lat < bounds.minLat || lat > bounds.maxLat) return false;
  if (bounds.minLon <= bounds.maxLon) {
    return lon >= bounds.minLon && lon <= bounds.maxLon;
  }
  return lon >= bounds.minLon || lon <= bounds.maxLon;
}

export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}
