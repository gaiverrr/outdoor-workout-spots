"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Map, { Marker } from "react-map-gl/maplibre";
import type { CalisthenicsSpot } from "@/data/calisthenics-spots.types";
import { useUserLocation } from "@/hooks/useUserLocation";
import { useTelegramWebApp } from "@/hooks/useTelegramWebApp";
import { getDistanceKm, formatDistance } from "@/lib/distance";
import "maplibre-gl/dist/maplibre-gl.css";

interface SpotDetailClientProps {
  spot: CalisthenicsSpot;
}

export function SpotDetailClient({ spot }: SpotDetailClientProps) {
  const router = useRouter();
  const [imageError, setImageError] = useState<Record<number, boolean>>({});
  const [shareStatus, setShareStatus] = useState("");
  const shareTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { location: userLocation } = useUserLocation();
  const { isTWA, showBackButton, hideBackButton } = useTelegramWebApp();

  useEffect(() => {
    if (!isTWA) return;
    const handleBack = () => {
      const isInternalNav = document.referrer && document.referrer.includes(window.location.host);
      if (isInternalNav) {
        router.back();
      } else {
        router.push("/");
      }
    };
    showBackButton(handleBack);
    return () => hideBackButton();
  }, [isTWA, showBackButton, hideBackButton, router]);

  useEffect(() => () => {
    if (shareTimer.current) clearTimeout(shareTimer.current);
  }, []);

  const flashShareStatus = (message: string) => {
    if (shareTimer.current) clearTimeout(shareTimer.current);
    setShareStatus(message);
    shareTimer.current = setTimeout(() => setShareStatus(""), 2500);
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: spot.title, url });
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") console.error("Share failed:", err);
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      flashShareStatus("Link copied");
    } catch {
      flashShareStatus("Couldn't copy link");
    }
  };

  const distance =
    userLocation && spot.lat != null && spot.lon != null
      ? getDistanceKm(userLocation, { lat: spot.lat, lon: spot.lon })
      : null;

  const images = spot.details?.images || [];
  const equipment = spot.details?.equipment || [];
  const description = spot.details?.description || "";

  return (
    <div className="min-h-dvh bg-app">
      {/* Sticky header */}
      {!isTWA && (
        <header className="sticky top-0 z-10 bg-app/90 backdrop-blur-sm border-b border-border px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => {
              const isInternalNav = document.referrer && document.referrer.includes(window.location.host);
              if (isInternalNav) {
                router.back();
              } else {
                router.push("/");
              }
            }}
            className="flex items-center gap-2 min-h-11 -ml-2 px-2 rounded-lg text-sm text-text-secondary hover:text-text-primary transition-colors focus-visible:outline-2 focus-visible:outline-accent-secondary"
            aria-label="Back"
            data-testid="back-button"
          >
            <svg className="w-5 h-5" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <div className="flex items-center gap-2">
            <span
              role="status"
              aria-live="polite"
              className="text-sm text-text-primary"
              data-testid="share-status"
            >
              {shareStatus}
            </span>
            <button
              type="button"
              onClick={handleShare}
              className="min-h-11 min-w-11 -mr-2 px-2 rounded-lg text-sm text-text-secondary hover:text-text-primary transition-colors focus-visible:outline-2 focus-visible:outline-accent-secondary"
              aria-label="Share this spot"
              data-testid="share-button"
            >
              Share
            </button>
          </div>
        </header>
      )}

      {/* Hero image */}
      {images.length > 0 && !imageError[0] ? (
        <div className="w-full aspect-video md:aspect-auto md:h-[min(420px,50vh)] bg-elevated relative">
          <Image
            src={images[0]}
            alt={spot.title}
            fill
            sizes="100vw"
            className="object-cover"
            onError={() => setImageError((prev) => ({ ...prev, [0]: true }))}
            priority
          />
        </div>
      ) : null}

      <div className="px-4 py-6 max-w-2xl mx-auto">
        {/* Title */}
        <h1 className="text-2xl font-bold text-text-primary mb-1" data-testid="spot-title">
          {spot.title}
        </h1>

        {/* Address */}
        {spot.address && (
          <p className="text-sm text-text-secondary mb-3">{spot.address}</p>
        )}

        {/* Rating + Distance */}
        <div className="flex items-center gap-3 mb-4">
          {spot.details?.rating != null && (
            <span className="text-sm text-text-secondary">
              Rating: {spot.details.rating}/100
            </span>
          )}
          {distance != null && (
            <span className="text-sm font-medium text-accent-secondary">
              {formatDistance(distance)} away
            </span>
          )}
        </div>

        {/* Equipment */}
        {equipment.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {equipment.map((item, i) => (
              <span
                key={`${item}-${i}`}
                className="px-3 py-1.5 bg-elevated border border-border rounded-lg text-sm text-text-secondary"
              >
                {item}
              </span>
            ))}
          </div>
        )}

        {/* Description */}
        {description && (
          <div className="mb-6">
            <p className="text-sm text-text-secondary leading-relaxed">{description}</p>
          </div>
        )}

        {/* Photo gallery */}
        {images.length > 1 && (
          <div className="mb-6">
            <h2 className="text-sm font-semibold text-text-primary mb-3">Photos</h2>
            <div
              tabIndex={0}
              role="region"
              aria-label="Photos"
              className="flex gap-2 overflow-x-auto scrollbar-hide snap-x rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
            >
              {images.slice(1).map((url, i) => (
                <div key={i} className="flex-shrink-0 w-60 h-40 snap-start rounded-lg overflow-hidden bg-elevated">
                  {!imageError[i + 1] ? (
                    <Image
                      src={url}
                      alt={`${spot.title} - ${i + 2}`}
                      width={240}
                      height={160}
                      className="w-full h-full object-cover"
                      onError={() => setImageError((prev) => ({ ...prev, [i + 1]: true }))}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-text-dim text-sm">
                      Unavailable
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mini map + directions */}
        {spot.lat != null && spot.lon != null && (
          <div className="mb-6">
            <h2 className="text-sm font-semibold text-text-primary mb-3">Location</h2>
            <div className="h-48 rounded-xl overflow-hidden border border-border mb-3" aria-hidden="true" inert>
              <Map
                initialViewState={{ longitude: spot.lon, latitude: spot.lat, zoom: 14 }}
                style={{ width: "100%", height: "100%" }}
                mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
                attributionControl={false}
                interactive={false}
              >
                <Marker longitude={spot.lon} latitude={spot.lat} anchor="center">
                  <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center border-2 border-white">
                    <span className="text-xs">💪</span>
                  </div>
                </Marker>
              </Map>
            </div>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lon}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center py-3 bg-accent text-app font-semibold rounded-lg
                hover:bg-accent-hover transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
              data-testid="open-google-maps"
            >
              Open in Google Maps
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
