import { z } from "zod";

export const socialSchema = z.object({
  enabled: z.boolean(), roundId: z.string().uuid(), votes: z.number().int().nonnegative(),
  required: z.number().int().positive(), listeners: z.number().int().nonnegative(),
  adminBalance: z.boolean(), canUndo: z.boolean(),
});
export type SocialState = z.infer<typeof socialSchema>;

export const settingsSchema = z.object({
  enabled: z.boolean(), percent: z.number().int().min(1).max(100), minimum: z.number().int().min(1).max(100),
  adminSkip: z.boolean(), requesterSkip: z.boolean(), adminBalance: z.boolean(),
});
export type Settings = z.infer<typeof settingsSchema>;

export const adminSchema = z.object({
  name: z.string(), settings: settingsSchema,
  events: z.array(z.object({
    at: z.number().int(), userId: z.string(), name: z.string().nullable(), action: z.string(), value: z.number().optional(),
  })).max(100),
});
export type Administration = z.infer<typeof adminSchema>;
export const balanceSchema = z.object({ success: z.boolean(), changed: z.boolean() });

export function protectedMusicPath(path: string[], method: string) {
  const [root, , operation] = path.map(part => part.toLowerCase());
  return root === "guilds" && (operation === "admin" || operation === "stats" ||
    (method !== "GET" && ["play", "control", "queue"].includes(operation)));
}

export function voteLabel(social?: SocialState) {
  return social?.enabled ? "Votar para saltar · " + social.votes + "/" + social.required : undefined;
}
