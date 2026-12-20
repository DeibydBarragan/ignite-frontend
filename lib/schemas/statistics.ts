import { z } from "zod";

const count = z.number().int().nonnegative();
const totals = z.object({ plays: count, measured: count, ms: count, legacy: count, artists: count, tracks: count });
const hours = z.array(count).length(24);
const ranking = z.array(z.object({ name: z.string(), image: z.string().nullable(), plays: count }));
export const consentSchema = z.object({ enabled: z.boolean() });
export const statisticsSchema = consentSchema.extend({
  source: z.enum(["local", "private", "history"]), truncated: z.boolean(),
  totals, previous: totals.extend({ period: z.string() }).nullable(),
  tracks: ranking, artists: ranking, users: ranking, genres: ranking, classified: count,
  heat: z.array(hours).length(7), hours, peak: count.max(23).nullable(),
  timeline: z.array(z.object({ date: z.string(), artist: z.string().nullable(), plays: count })),
  records: z.object({ streak: count, busiest: z.object({ date: z.string(), plays: count }).nullable() }),
});

export type Statistics = z.infer<typeof statisticsSchema>;
export type Scope = "requests" | "guild" | "presence";
