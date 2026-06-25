import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { difm } from "../lib/difm";
import type { Channel } from "../types";

export function useChannels() {
  return useQuery({
    queryKey: ["channels"],
    queryFn: difm.getChannels,
  });
}

export function useExploreCatalog(hasChannels: boolean) {
  return useQuery({
    queryKey: ["explore"],
    queryFn: difm.getExploreCatalog,
    enabled: hasChannels,
  });
}

export function useStarChannel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (baseKey: string) => difm.starChannel(baseKey),
    onSuccess: (result) => {
      queryClient.setQueryData<Channel[]>(["channels"], result.channels);
      void queryClient.invalidateQueries({ queryKey: ["explore"] });
    },
  });
}

export function useUnstarChannel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (baseKey: string) => difm.unstarChannel(baseKey),
    onSuccess: (result) => {
      queryClient.setQueryData<Channel[]>(["channels"], result.channels);
      void queryClient.invalidateQueries({ queryKey: ["explore"] });
    },
  });
}

export function useNowPlaying(enabled: boolean) {
  return useQuery({
    queryKey: ["nowPlaying"],
    queryFn: difm.getNowPlaying,
    refetchInterval: 20_000,
    enabled,
  });
}

export function useImportChannels() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: difm.importChannels,
    onSuccess: (result) => {
      if ("channels" in result) {
        queryClient.setQueryData<Channel[]>(["channels"], result.channels);
        void queryClient.invalidateQueries({ queryKey: ["explore"] });
      }
    },
  });
}

export function useClearChannels() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: difm.clearChannels,
    onSuccess: () => {
      queryClient.setQueryData<Channel[] | null>(["channels"], null);
      queryClient.setQueryData<Channel[] | null>(["explore"], null);
    },
  });
}

export function useListenStatsQuery(enabled = true) {
  return useQuery({
    queryKey: ["listenStats"],
    queryFn: difm.getListenStats,
    enabled,
    staleTime: 0,
    refetchOnMount: "always",
  });
}

export function useResetListenStats() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: difm.resetListenStats,
    onSuccess: () => {
      queryClient.setQueryData(["listenStats"], {
        channels: {},
        session: null,
      });
    },
  });
}
