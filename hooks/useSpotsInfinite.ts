/**
 * Hook to fetch paginated spots using TanStack Query infinite scroll
 */

import { useMemo } from "react";
import { useInfiniteQuery, keepPreviousData } from "@tanstack/react-query";
import type { CalisthenicsSpot } from "@/data/calisthenics-spots.types";
import type { MapBounds } from "@/components/Map/SpotsMap";

interface PaginatedResponse {
  spots: CalisthenicsSpot[];
  pagination: {
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

interface UseSpotsInfiniteParams {
  limit?: number;
  searchQuery?: string;
  bounds?: MapBounds | null;
}

async function fetchSpots({
  pageParam = 0,
  limit,
  searchQuery,
  bounds,
}: {
  pageParam: number;
  limit: number;
  searchQuery?: string;
  bounds?: MapBounds | null;
}): Promise<PaginatedResponse> {
  const params = new URLSearchParams({
    limit: limit.toString(),
    offset: pageParam.toString(),
  });

  if (searchQuery) {
    params.set("search", searchQuery);
  }

  // Add map bounds for viewport filtering
  if (bounds) {
    params.set("minLat", (Math.floor(bounds.minLat * 100) / 100).toFixed(2));
    params.set("maxLat", (Math.ceil(bounds.maxLat * 100) / 100).toFixed(2));
    params.set("minLon", (Math.floor(bounds.minLon * 100) / 100).toFixed(2));
    params.set("maxLon", (Math.ceil(bounds.maxLon * 100) / 100).toFixed(2));
  }

  const response = await fetch(`/api/spots?${params}`);

  if (!response.ok) {
    throw new Error("Failed to fetch spots");
  }

  return response.json();
}

export function useSpotsInfinite({
  limit = 100,
  searchQuery = "",
  bounds,
}: UseSpotsInfiniteParams = {}) {
  const query = useInfiniteQuery({
    queryKey: ["spots", { limit, searchQuery, bounds }],
    queryFn: ({ pageParam }) => fetchSpots({ pageParam, limit, searchQuery, bounds }),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore
        ? lastPage.pagination.offset + lastPage.spots.length
        : undefined,
    initialPageParam: 0,
    enabled: bounds !== undefined,
    placeholderData: keepPreviousData,
  });

  const spots = useMemo(
    () => query.data?.pages.flatMap((page) => page.spots) ?? [],
    [query.data]
  );

  return {
    spots,
    hasMore: query.hasNextPage ?? false,
    loading: query.isLoading || (query.isPending && bounds === undefined),
    loadingMore: query.isFetchingNextPage,
    error: query.error?.message ?? null,
    loadMore: () => query.fetchNextPage(),
    refetch: () => query.refetch(),
  };
}
