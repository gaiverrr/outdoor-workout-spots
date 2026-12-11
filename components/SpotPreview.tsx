"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import type { SpotWithDistance } from "@/hooks/useSpotsWithDistance";
import { formatDistance } from "@/lib/distance";

interface SpotPreviewProps {
  spot: SpotWithDistance;
  onClose: () => void;
}

export function SpotPreview({ spot, onClose }: SpotPreviewProps) {
  const firstImage = spot.details?.images?.[0];
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !ref.current?.offsetParent) return;
      onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="md:hidden fixed bottom-20 inset-x-3 z-30 min-h-[112px] bg-surface border border-border rounded-xl shadow-lg
        animate-[slideUp_200ms_ease-out]"
      data-testid="spot-preview"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-1 right-1 w-10 h-10 flex items-center justify-center
          rounded-full text-text-secondary hover:text-text-primary hover:bg-elevated transition-colors"
        aria-label="Close preview"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <div className="flex gap-3 p-3">
        {firstImage && (
          <div className="w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden bg-elevated">
            <Image
              src={firstImage}
              alt={spot.title}
              width={80}
              height={80}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="flex-1 min-w-0 pr-8">
          <h3 className="text-sm font-semibold text-text-primary truncate mb-1">
            {spot.title}
          </h3>
          <div className="flex items-center gap-2 text-xs text-text-secondary mb-2">
            {spot.distanceKm != null && (
              <span className="text-accent-secondary font-medium">
                {formatDistance(spot.distanceKm)}
              </span>
            )}
            {spot.details?.rating != null && (
              <span>Rating: {spot.details.rating}</span>
            )}
          </div>
          <Link
            href={`/spots/${spot.id}`}
            className="inline-flex items-center min-h-10 px-4 text-sm font-semibold bg-accent text-app rounded-lg
              hover:bg-accent-hover transition-colors duration-150"
            data-testid="preview-view-details"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}
