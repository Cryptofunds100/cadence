import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";

import { useAuthStore } from "./auth";
import type { Database } from "./database.types";
import { supabase } from "./supabase";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type ProfileUpdate =
  Database["public"]["Tables"]["profiles"]["Update"];

/** A profile is considered onboarded once it has a display name. */
export function isOnboarded(profile: Profile | null | undefined): boolean {
  return !!profile?.display_name && profile.display_name.trim().length > 0;
}

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function useProfile(): UseQueryResult<Profile | null> {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ["profile", userId],
    queryFn: () => fetchProfile(userId as string),
    enabled: !!userId,
    staleTime: 30_000,
  });
}

export function useUpdateProfile() {
  const userId = useAuthStore((s) => s.session?.user.id);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (patch: ProfileUpdate): Promise<Profile> => {
      if (!userId) throw new Error("Not signed in.");
      const { data, error } = await supabase
        .from("profiles")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", userId)
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["profile", userId], data);
    },
  });
}

/**
 * Upload a local image to the avatars bucket under {userId}/avatar.{ext}
 * and return its public URL.
 */
export async function uploadAvatar(
  userId: string,
  localUri: string,
): Promise<string> {
  const ext = localUri.split(".").pop()?.toLowerCase() ?? "jpg";
  const contentType = ext === "png" ? "image/png" : "image/jpeg";
  const path = `${userId}/avatar.${ext}`;

  const res = await fetch(localUri);
  const arrayBuffer = await res.arrayBuffer();

  const { error } = await supabase.storage
    .from("avatars")
    .upload(path, arrayBuffer, { contentType, upsert: true });
  if (error) throw error;

  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  // Cache-bust so an updated avatar shows immediately.
  return `${data.publicUrl}?v=${Date.now()}`;
}
