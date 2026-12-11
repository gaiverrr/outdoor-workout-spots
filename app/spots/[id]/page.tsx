import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CalisthenicsSpot } from "@/data/calisthenics-spots.types";
import { db } from "@/lib/db";
import { rowToSpot } from "@/lib/spots";
import { SpotDetailClient } from "./SpotDetailClient";

// Allow rendering pages that weren't pre-generated
export const dynamicParams = true;

// Use Incremental Static Regeneration (ISR)
// Pages will be generated on-demand and cached for 1 hour
export const revalidate = 3600;

async function getSpotById(id: string): Promise<CalisthenicsSpot | null> {
  if (!/^\d+$/.test(id)) return null;
  const numericId = Number(id);
  if (!Number.isSafeInteger(numericId)) return null;

  const result = await db.execute({
    sql: "SELECT * FROM spots WHERE id = ?",
    args: [numericId],
  });

  if (result.rows.length === 0) {
    return null;
  }

  return rowToSpot(result.rows[0]);
}

export async function generateStaticParams() {
  // Don't pre-generate any pages to avoid Vercel's 75MB deployment limit
  // With ISR (revalidate = 3600), pages will be generated on-demand
  // and cached for 1 hour, providing good performance without the huge bundle
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const spot = await getSpotById(id);

  if (!spot) {
    return {
      title: "Spot Not Found",
    };
  }

  const title = `${spot.title} - Outdoor Workout Spots`;
  const description =
    spot.details?.description?.slice(0, 200) ||
    (spot.address
      ? `Outdoor workout spot: ${spot.title}, ${spot.address}`
      : `Outdoor workout spot: ${spot.title}`);
  const image = spot.details?.images?.[0];

  return {
    metadataBase: new URL(
      process.env.APP_URL ||
        (process.env.VERCEL_PROJECT_PRODUCTION_URL
          ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
          : "https://outdoor-workout-spots.vercel.app")
    ),
    title,
    description,
    alternates: {
      canonical: `/spots/${spot.id}`,
    },
    openGraph: {
      type: "website",
      url: `/spots/${spot.id}`,
      title,
      description,
      ...(image ? { images: [{ url: image, alt: spot.title }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function SpotDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const spot = await getSpotById(id);

  if (!spot) {
    notFound();
  }

  return <SpotDetailClient spot={spot} />;
}
