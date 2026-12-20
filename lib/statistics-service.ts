import { httpRequest } from "./http";
import { musicUrl } from "./music-player-api";
import { consentSchema, statisticsSchema, type Scope } from "./schemas/statistics";

function path(guildId: string) {
  return musicUrl("guilds/" + encodeURIComponent(guildId) + "/stats");
}

export function getStatistics(guildId: string, scope: Scope, period: string, tz: string, signal: AbortSignal) {
  return httpRequest(path(guildId) + "?" + new URLSearchParams({ scope, period, tz }), statisticsSchema,
    { signal, cache: "no-store", timeoutMs: 12000 });
}

export function saveConsent(guildId: string, enabled: boolean) {
  return httpRequest(path(guildId), consentSchema, { method: "PUT", body: JSON.stringify({ enabled }) });
}
