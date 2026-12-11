import { useQuery } from "@tanstack/react-query";
import type { CalisthenicsSpot } from "@/data/calisthenics-spots.types";

async function fetchSpot(id: number): Promise<CalisthenicsSpot> {
  const response = await fetch(`/api/spots/${id}`);
  if (!response.ok) throw new Error("Failed to fetch spot");
  const data: { spot: CalisthenicsSpot } = await response.json();
  return data.spot;
}

export function useSpot(id: number | null) {
  const query = useQuery({
    queryKey: ["spot", id],
    queryFn: () => fetchSpot(id as number),
    enabled: id != null,
    staleTime: 60 * 60 * 1000,
    retry: false,
  });

  return { spot: query.data ?? null, loading: query.isLoading };
}
