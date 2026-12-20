import { create } from "zustand";
import { useGuildStore } from "@/features/guild/guild-store";
import type { SocialState } from "@/lib/social";

const store = create<{guildId?: string; state?: SocialState}>(() => ({}));

export function updateSocial(guildId: string, state?: SocialState) {
  if (useGuildStore.getState().selectedGuildId === guildId) store.setState({guildId, state});
}

export function currentSocial(guildId: string) {
  const data = store.getState();
  return data.guildId === guildId ? data.state : undefined;
}

export function useSocial() {
  const guildId = useGuildStore(s => s.selectedGuildId);
  return store(data => guildId === data.guildId ? data.state : undefined);
}
