import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { difm } from "../lib/difm";
import type { Channel } from "../types";

export function useChannels() {
  return useQuery({
    queryKey: ["channels"],
    queryFn: difm.getChannels,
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
    },
  });
}
