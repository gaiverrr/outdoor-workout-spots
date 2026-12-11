import { useQuery, keepPreviousData } from "@tanstack/react-query";
import type { SpotPointTuple } from "@/lib/spots";

const EMPTY: SpotPointTuple[] = [];

async function fetchPoints(search: string): Promise<SpotPointTuple[]> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  const query = params.toString();
  const response = await fetch(`/api/spots/points${query ? `?${query}` : ""}`);
  if (!response.ok) throw new Error("Failed to fetch spot points");
  const data: { points: SpotPointTuple[] } = await response.json();
  return data.points;
}

export function useSpotPoints(searchQuery = "") {
  const search = searchQuery.trim();
  const query = useQuery({
    queryKey: ["spot-points", search],
    queryFn: () => fetchPoints(search),
    staleTime: Infinity,
    gcTime: 30 * 60 * 1000,
    placeholderData: keepPreviousData,
  });

  return {
    points: query.data ?? EMPTY,
    loading: query.isLoading,
    isPlaceholder: query.isPlaceholderData,
    error: query.error?.message ?? null,
  };
}
