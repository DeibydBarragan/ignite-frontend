import { socialSchema } from "../social";
import { z } from "zod";

export const songSchema = z.object({
  id: z.string().min(1),
  trackId: z.string().min(1).optional(),
  title: z.string().min(1),
  artist: z.string().min(1),
  albumArt: z.string().min(1),
  coverUrl: z.string().nullable().optional(),
  duration: z.number().nonnegative(),
  formattedDuration: z.string().optional(),
  source: z.enum(["youtube", "spotify"]),
  url: z.string().min(1),
  category: z.enum(["lofi", "gaming", "synthwave", "hits", "rock"]).catch("hits"),
  isLyric: z.boolean().optional(),
  isAutoplay: z.boolean().optional(),
  isLive: z.boolean().optional(),
  playCount: z.number().optional(),
  rank: z.number().optional(),
  requestedBy: z
    .object({
      id: z.string(),
      username: z.string(),
      avatar: z.string().nullable(),
    })
    .nullable()
    .optional(),
});

export const apiPlayerStateSchema = z.object({
  hasQueue: z.boolean(),
  isPlaying: z.boolean(),
  isPaused: z.boolean(),
  currentTime: z.number().nonnegative(),
  duration: z.number().nonnegative(),
  volume: z.number().min(0).max(100),
  repeatMode: z.enum(["off", "track", "queue"]),
  autoplay: z.boolean(),
  filter: z.string().nullable(),
  voiceChannel: z.object({ id: z.string(), name: z.string() }).nullable().default(null),
  currentSong: songSchema.nullable().default(null),
  queue: z.array(songSchema).default([]),
  social: socialSchema.optional(),
  disconnectReason: z.string().nullable().default(null),
});

export const apiGuildSchema = z.object({
  id: z.string(),
  name: z.string(),
  icon: z.string().nullable(),
  memberCount: z.number().nonnegative(),
});

export const apiVoiceMemberSchema = z.object({
  id: z.string(),
  username: z.string(),
  avatar: z.string().nullable(),
  bot: z.boolean(),
});

export const apiVoiceChannelSchema = z.object({
  id: z.string(),
  name: z.string(),
  bitrate: z.number().nonnegative(),
  userLimit: z.number().nonnegative(),
  userCount: z.number().nonnegative(),
  botPresent: z.boolean(),
  members: z.array(apiVoiceMemberSchema),
});

export const apiVoiceStatusSchema = z.object({
  bot: z.object({ id: z.string(), name: z.string() }).nullable(),
  user: z.object({ id: z.string(), name: z.string() }).nullable(),
  canControl: z.boolean(),
});

export const guildListResponseSchema = z.object({
  guilds: z.array(apiGuildSchema).default([]),
});

export const voiceChannelListResponseSchema = z.object({
  channels: z.array(apiVoiceChannelSchema).default([]),
});

export const voiceStatusResponseSchema = apiVoiceStatusSchema;

export const playerStateResponseSchema = apiPlayerStateSchema;

export const playResponseSchema = z.object({
  success: z.boolean(),
  started: z.boolean().optional(),
  position: z.number().optional(),
  // El bot devuelve `null` explícito cuando no hay canción/playlist resuelta.
  song: songSchema.nullish(),
  playlist: z
    .object({ name: z.string().nullable(), count: z.number(), truncated: z.boolean().optional(), omitted: z.number().optional() })
    .nullish(),
  error: z.string().optional(),
});

export const controlResponseSchema = z.object({
  pendingVote: z.boolean().optional(),
  success: z.boolean(),
  message: z.string().optional(),
  error: z.string().optional(),
});

export const resolvePlaylistResponseSchema = z.object({
  kind: z.string().optional(), name: z.string().optional(),
  success: z.boolean().optional(),
  count: z.number().optional(),
  truncated: z.boolean().optional(),
  tracks: z.array(songSchema).default([]),
  songs: z.array(songSchema).default([]),
});

export const recommendationsResponseSchema = z.object({
  source: z.enum(["radio", "top", "empty"]).default("empty"),
  basedOn: songSchema.nullable().default(null),
  songs: z.array(songSchema).default([]),
});

export const topSongsResponseSchema = z.object({
  songs: z.array(songSchema).default([]),
});

export const suggestionsResponseSchema = z.object({
  suggestions: z.array(z.string()).default([]),
});

export const searchResponseSchema = z.object({
  results: z.array(songSchema).default([]),
});

const playlistFields = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  name: z.string().optional(),
  url: z.string().min(1),
  thumbnail: z.string().min(1),
  cover: z.string().optional(),
  trackCount: z.number().int().nonnegative().default(0),
  uploader: z.string().optional(),
  author: z.string().optional(),
  source: z.enum(["youtube", "spotify"]).default("youtube"),
});
export const playlistSearchResultSchema = playlistFields.transform((item) => ({
  ...item,
  name: item.name || item.title,
  cover: item.cover || item.thumbnail,
  author: item.author || item.uploader || "YouTube",
  uploader: item.uploader || item.author || "YouTube",
}));

export const searchPlaylistsResponseSchema = z.object({
  query: z.string().optional(),
  results: z.array(playlistSearchResultSchema).default([]),
});

export const queueActionSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  error: z.string().optional(),
});

export const undoSchema = z.object({
  success: z.boolean().default(true),
  restored: z.number().optional(),
  error: z.string().optional(),
});

// Contratos optativos. Una respuesta antigua sin nextCursor no es una página.
export const artistIdSchema = z.string().regex(/^UC[A-Za-z0-9_-]{22}$/);
export const albumIdSchema = z.string().regex(/^MPRE[A-Za-z0-9_-]{4,124}$/);
export const cursorSchema = z.string().regex(/^[A-Za-z0-9_-]{22,64}$/);
export const artistSchema = z.object({
  artistId: artistIdSchema,
  name: z.string().min(1),
  image: z.url().optional(),
  subtitle: z.string().optional(),
});
const discoverySongSchema = songSchema.extend({ artists: z.array(artistSchema).optional() });
export const releaseSchema = z.object({
  albumId: albumIdSchema,
  title: z.string().min(1),
  artists: z.array(artistSchema),
  kind: z.enum(["album", "single_ep"]),
  cover: z.url().optional(),
  year: z.number().int().min(1000).max(9999).optional(),
});
const albumTrackSchema = z.object({
  disc: z.number().int().positive(),
  position: z.number().int().positive(),
  title: z.string().min(1),
  artists: z.array(artistSchema),
  song: discoverySongSchema.nullable(),
});
const discoveryPlaylistSchema = playlistFields.extend({
  name: z.string(),
  cover: z.string(),
  author: z.string(),
  uploader: z.string(),
  trackCount: z.number().int().nonnegative(),
  source: z.literal("youtube"),
});
const page = <T extends z.ZodType>(item: T) => z.object({
  results: z.array(item).max(15),
  nextCursor: cursorSchema.nullable(),
});
const preview = <T extends z.ZodType>(item: T) => z.object({
  results: z.array(item),
  canExpand: z.boolean(),
});
const query = { query: z.string() };
export const videoPageSchema = page(discoverySongSchema).extend(query);
export const playlistPageSchema = page(discoveryPlaylistSchema).extend(query);
export const artistPageSchema = page(artistSchema).extend(query);
export const artistSongsSchema = page(discoverySongSchema);
export const artistAlbumsSchema = page(releaseSchema);
export const albumPageSchema = page(albumTrackSchema).extend({ album: releaseSchema });
export const presentingSchema = discoveryPlaylistSchema.nullable();
export const artistProfileSchema = z.object({
  artist: artistSchema,
  description: z.string().optional(),
  songs: preview(discoverySongSchema).optional(),
  related: z.array(artistSchema).optional(),
  latest: releaseSchema.optional(),
  appearances: z.array(releaseSchema).optional(),
  albums: preview(releaseSchema).optional(),
  singles: preview(releaseSchema).optional(),
  // Ausente si falta resolverlo, null si se ha confirmado que no hay lista.
  presenting: presentingSchema.optional(),
});
