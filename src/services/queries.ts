import { queryOptions } from "@tanstack/react-query";
import { api } from "./api";

export const intrusionQuery = () =>
  queryOptions({
    queryKey: ["intrusion"],
    queryFn: api.detectIntrusion,
    refetchInterval: 8000,
    retry: 0,
  });

export const healthQuery = () =>
  queryOptions({
    queryKey: ["health"],
    queryFn: api.health,
    refetchInterval: 20000,
    retry: 0,
  });

export const packetQuery = () => queryOptions({
  queryKey: ["packet-stats"], queryFn: api.packetStats, refetchInterval: 2000, retry: 0,
});
