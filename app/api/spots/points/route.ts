import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { escapeLike, type SpotPointTuple } from "@/lib/spots";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  search: z.string().trim().max(200).optional(),
});

const round = (value: number) => Math.round(value * 1e5) / 1e5;

export async function GET(request: NextRequest) {
  const params = querySchema.safeParse({
    search: request.nextUrl.searchParams.get("search") ?? undefined,
  });

  if (!params.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: params.error.issues },
      { status: 400 }
    );
  }

  const { search } = params.data;
  let sql = "SELECT id, lat, lon FROM spots WHERE lat IS NOT NULL AND lon IS NOT NULL";
  const args: string[] = [];

  if (search) {
    sql += " AND (title LIKE ? ESCAPE '\\' OR address LIKE ? ESCAPE '\\')";
    const term = `%${escapeLike(search)}%`;
    args.push(term, term);
  }

  try {
    const result = await db.execute({ sql, args });
    const points: SpotPointTuple[] = result.rows.map((row) => [
      Number(row.id),
      round(Number(row.lat)),
      round(Number(row.lon)),
    ]);

    return NextResponse.json(
      { points },
      {
        headers: {
          "Cache-Control": search
            ? "public, s-maxage=300, stale-while-revalidate=3600"
            : "public, s-maxage=86400, stale-while-revalidate=604800",
        },
      }
    );
  } catch (error) {
    console.error("Error loading spot points:", error);
    return NextResponse.json({ error: "Failed to load spot points" }, { status: 500 });
  }
}
