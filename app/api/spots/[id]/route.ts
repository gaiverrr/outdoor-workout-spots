import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rowToSpot } from "@/lib/spots";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid spot id" }, { status: 400 });
  }

  try {
    const result = await db.execute({
      sql: "SELECT * FROM spots WHERE id = ?",
      args: [Number(id)],
    });

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Spot not found" }, { status: 404 });
    }

    return NextResponse.json(
      { spot: rowToSpot(result.rows[0]) },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } }
    );
  } catch (error) {
    console.error("Error loading spot:", error);
    return NextResponse.json({ error: "Failed to load spot" }, { status: 500 });
  }
}
