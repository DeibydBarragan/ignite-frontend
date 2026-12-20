import {
  Disc3, MicVocal, Timer, AudioLines, Radio, DiscAlbum,
  ArrowRightCircle,
  ListMusic,
  ListPlus,
  MessageSquareQuote,
  Music,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Shuffle,
  SkipForward,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import type { VoiceCommandId } from "../types/voice-types";

const ICON_PROPS = { size: 15, strokeWidth: 1.5 };

export const VOICE_COMMAND_ICONS: Record<VoiceCommandId, React.ReactNode> = {
  play: <Music {...ICON_PROPS} />,
  play_next: <ArrowRightCircle {...ICON_PROPS} />,
  enqueue: <ListPlus {...ICON_PROPS} />,
  skip: <SkipForward {...ICON_PROPS} />,
  pause: <Pause {...ICON_PROPS} />,
  resume: <Play {...ICON_PROPS} />,
  stop: <Square {...ICON_PROPS} />,
  previous: <RotateCcw {...ICON_PROPS} />,
  shuffle: <Shuffle {...ICON_PROPS} />,
  autoplay_on: <Repeat {...ICON_PROPS} />,
  autoplay_off: <Repeat {...ICON_PROPS} />,
  volume: <Volume2 {...ICON_PROPS} />,
  queue: <ListMusic {...ICON_PROPS} />,
  track: <Disc3 {...ICON_PROPS} />,
  artist: <MicVocal {...ICON_PROPS} />,
  remaining: <Timer {...ICON_PROPS} />,
  similar: <AudioLines {...ICON_PROPS} />,
  radio: <Radio {...ICON_PROPS} />,
  dj: <DiscAlbum {...ICON_PROPS} />,
  requester: <MessageSquareQuote {...ICON_PROPS} />,
  hola_que_hace: <Sparkles {...ICON_PROPS} />,
};
