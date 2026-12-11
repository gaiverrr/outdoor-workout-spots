"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Coordinates } from "@/lib/distance";

export type { Coordinates };

export type LocationStatus = "idle" | "loading" | "granted" | "denied" | "error";

export interface UseUserLocationResult {
  location: Coordinates | null;
  status: LocationStatus;
  error: string | null;
  requestLocation: () => void;
}

async function getUserLocation(): Promise<Coordinates> {
  if (!navigator.geolocation) {
    throw new Error("Geolocation is not supported by your browser");
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        });
      },
      (err) => {
        reject(err);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000, // 5 minutes - cache location for 5 minutes
      }
    );
  });
}

const REQUESTED_KEY = ["userLocationRequested"];

async function getPermissionState(): Promise<PermissionState | "unsupported"> {
  if (!navigator.permissions?.query) return "unsupported";
  try {
    const result = await navigator.permissions.query({ name: "geolocation" });
    return result.state;
  } catch {
    return "unsupported";
  }
}

function isGeolocationError(error: unknown): error is GeolocationPositionError {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as GeolocationPositionError).code === "number"
  );
}

export function useUserLocation(): UseUserLocationResult {
  const queryClient = useQueryClient();

  const permission = useQuery({
    queryKey: ["geolocationPermission"],
    queryFn: getPermissionState,
    staleTime: Infinity,
  });

  const requested = useQuery({
    queryKey: REQUESTED_KEY,
    queryFn: () => false,
    initialData: false,
    staleTime: Infinity,
  });

  const query = useQuery({
    queryKey: ["userLocation"],
    queryFn: getUserLocation,
    enabled: requested.data || permission.data === "granted",
    retry: false,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  let status: LocationStatus = "idle";
  if (query.isFetching && !query.data) {
    status = "loading";
  } else if (query.isSuccess) {
    status = "granted";
  } else if (query.error && isGeolocationError(query.error)) {
    status = query.error.code === 1 ? "denied" : "error";
  } else if (query.error) {
    status = "error";
  }

  return {
    location: query.data ?? null,
    status,
    error: query.error?.message ?? null,
    requestLocation: () => {
      if (requested.data) {
        query.refetch();
      } else {
        queryClient.setQueryData(REQUESTED_KEY, true);
      }
    },
  };
}
