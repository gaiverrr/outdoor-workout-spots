import { useMemo, useCallback } from "react";
import Supercluster from "supercluster";
import type { Bounds, SpotPointTuple } from "@/lib/spots";

interface PointProps {
  id: number;
}

interface ClusterProps {
  cluster: true;
  cluster_id: number;
  point_count: number;
  point_count_abbreviated: string | number;
}

export interface ClusterPoint {
  type: "cluster";
  id: number;
  lat: number;
  lon: number;
  count: number;
  countAbbreviated: string | number;
}

export interface SpotPoint {
  type: "spot";
  id: number;
  lat: number;
  lon: number;
}

export type MapPoint = ClusterPoint | SpotPoint;

interface UseMapClustersParams {
  points: SpotPointTuple[];
  zoom: number;
  bounds?: Bounds | null;
}

const CLUSTER_OPTIONS: Supercluster.Options<PointProps, ClusterProps> = {
  radius: 60,
  maxZoom: 14,
  minZoom: 0,
  minPoints: 2,
};

const MAX_EXPANSION_ZOOM = 16;

export function useMapClusters({ points, zoom, bounds }: UseMapClustersParams) {
  const supercluster = useMemo(() => {
    if (points.length === 0) return null;
    const index = new Supercluster<PointProps, ClusterProps>(CLUSTER_OPTIONS);
    index.load(
      points.map(([id, lat, lon]) => ({
        type: "Feature" as const,
        properties: { id },
        geometry: { type: "Point" as const, coordinates: [lon, lat] },
      }))
    );
    return index;
  }, [points]);

  const zoomLevel = Math.floor(zoom);
  const minLon = bounds?.minLon ?? -180;
  const minLat = bounds?.minLat ?? -90;
  const maxLon = bounds?.maxLon ?? 180;
  const maxLat = bounds?.maxLat ?? 90;

  const mapPoints = useMemo((): MapPoint[] => {
    if (!supercluster) return [];
    return supercluster
      .getClusters([minLon, minLat, maxLon, maxLat], zoomLevel)
      .map((feature): MapPoint => {
        const [lon, lat] = feature.geometry.coordinates;
        const props = feature.properties;
        if ("cluster" in props && props.cluster) {
          return {
            type: "cluster",
            id: props.cluster_id,
            lat,
            lon,
            count: props.point_count,
            countAbbreviated: props.point_count_abbreviated,
          };
        }
        return { type: "spot", id: (props as PointProps).id, lat, lon };
      });
  }, [supercluster, minLon, minLat, maxLon, maxLat, zoomLevel]);

  const expandCluster = useCallback(
    (clusterId: number, lat: number, lon: number) => {
      if (!supercluster) return null;
      try {
        const expansionZoom = supercluster.getClusterExpansionZoom(clusterId);
        return { lat, lon, zoom: Math.min(expansionZoom, MAX_EXPANSION_ZOOM) };
      } catch {
        return null;
      }
    },
    [supercluster]
  );

  return { points: mapPoints, expandCluster };
}
