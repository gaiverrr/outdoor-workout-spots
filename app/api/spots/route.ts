import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { boundsSql, escapeLike, rowToSpot } from "@/lib/spots";

export const dynamic = "force-dynamic";

// Allowed origins for CORS
const ALLOWED_ORIGINS = [
  "http://localhost:3000",
  "http://localhost:3001",
  ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
  ...(process.env.ALLOWED_ORIGINS?.split(",").map(o => o.trim()) || []),
];

// Helper to get allowed origin
function getAllowedOrigin(requestOrigin: string | null): string | null {
  if (!requestOrigin) {
    return null;
  }

  // Allow exact matches
  if (ALLOWED_ORIGINS.includes(requestOrigin)) {
    return requestOrigin;
  }

  // In development, allow any localhost port
  if (process.env.NODE_ENV === "development" && requestOrigin.startsWith("http://localhost:")) {
    return requestOrigin;
  }

  return null;
}

// Zod schema for query parameter validation
const spotsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(500).default(100),
  offset: z.coerce.number().int().min(0).default(0),
  search: z.string().trim().max(200).optional(),
  minLat: z.coerce.number().min(-90).max(90).optional(),
  maxLat: z.coerce.number().min(-90).max(90).optional(),
  minLon: z.coerce.number().min(-180).max(180).optional(),
  maxLon: z.coerce.number().min(-180).max(180).optional(),
})
  .refine(
    (p) => {
      const set = [p.minLat, p.maxLat, p.minLon, p.maxLon].filter((v) => v !== undefined).length;
      return set === 0 || set === 4;
    },
    { message: "minLat, maxLat, minLon and maxLon must be provided together" }
  )
  .refine((p) => p.minLat === undefined || p.maxLat === undefined || p.minLat <= p.maxLat, {
    message: "minLat must not be greater than maxLat",
  });

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    // Validate and parse query parameters with Zod
    // Convert null to undefined for optional parameters
    const params = spotsQuerySchema.safeParse({
      limit: searchParams.get("limit") ?? undefined,
      offset: searchParams.get("offset") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      minLat: searchParams.get("minLat") ?? undefined,
      maxLat: searchParams.get("maxLat") ?? undefined,
      minLon: searchParams.get("minLon") ?? undefined,
      maxLon: searchParams.get("maxLon") ?? undefined,
    });

    if (!params.success) {
      return NextResponse.json(
        {
          error: "Invalid query parameters",
          details: params.error.issues,
        },
        { status: 400 }
      );
    }

    const { limit, offset, search, minLat, maxLat, minLon, maxLon } = params.data;

    let sql = "SELECT * FROM spots WHERE 1=1";
    const args: (string | number)[] = [];
    let centerLat: number | undefined;
    let centerLon: number | undefined;

    if (
      minLat !== undefined &&
      maxLat !== undefined &&
      minLon !== undefined &&
      maxLon !== undefined
    ) {
      const bounds = boundsSql({ minLat, maxLat, minLon, maxLon });
      sql += ` AND ${bounds.sql}`;
      args.push(...bounds.args);
      centerLat = (minLat + maxLat) / 2;
      centerLon =
        minLon <= maxLon
          ? (minLon + maxLon) / 2
          : ((((minLon + maxLon + 360) / 2 + 180) % 360) + 360) % 360 - 180;
    }

    if (search) {
      sql += " AND (title LIKE ? ESCAPE '\\' OR address LIKE ? ESCAPE '\\')";
      const searchTerm = `%${escapeLike(search)}%`;
      args.push(searchTerm, searchTerm);
    }

    if (centerLat !== undefined && centerLon !== undefined) {
      sql += " ORDER BY ((lat - ?) * (lat - ?)) + ((lon - ?) * (lon - ?)) ASC, id ASC";
      args.push(centerLat, centerLat, centerLon, centerLon);
    } else {
      sql += " ORDER BY id ASC";
    }

    sql += " LIMIT ? OFFSET ?";
    args.push(limit + 1, offset);

    const result = await db.execute({ sql, args });
    const hasMore = result.rows.length > limit;
    const spots = result.rows.slice(0, limit).map(rowToSpot);

    const response = NextResponse.json(
      {
        spots,
        pagination: {
          limit,
          offset,
          hasMore,
        },
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );

    // Add CORS headers with origin allowlist
    const requestOrigin = request.headers.get("origin");
    const allowedOrigin = getAllowedOrigin(requestOrigin);

    if (allowedOrigin) {
      response.headers.set("Access-Control-Allow-Origin", allowedOrigin);
      response.headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
      response.headers.set("Access-Control-Allow-Headers", "Content-Type");
    } else if (requestOrigin) {
      // Log rejected origins in development for debugging
      if (process.env.NODE_ENV === "development") {
        console.warn(`CORS: Rejected origin "${requestOrigin}". Add to ALLOWED_ORIGINS env var if needed.`);
      }
      // Note: We don't set CORS headers for disallowed origins
      // The browser will block the request, which is the desired behavior
    }

    return response;
  } catch (error) {
    console.error("Error loading spots:", error);
    return NextResponse.json(
      { error: "Failed to load spots" },
      { status: 500 }
    );
  }
}

// Handle CORS preflight requests
export async function OPTIONS(request: NextRequest) {
  const requestOrigin = request.headers.get("origin");
  const allowedOrigin = getAllowedOrigin(requestOrigin);

  const headers: HeadersInit = {
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400", // 24 hours
  };

  if (allowedOrigin) {
    headers["Access-Control-Allow-Origin"] = allowedOrigin;
  } else if (requestOrigin && process.env.NODE_ENV === "development") {
    console.warn(`CORS OPTIONS: Rejected origin "${requestOrigin}"`);
  }

  return new NextResponse(null, {
    status: 204,
    headers,
  });
}
