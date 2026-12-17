export interface TrackArtwork {
  small: string;
  medium: string;
  large: string;
  mirrors?: string[];
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  artistHandle: string;
  artistVerified: boolean;
  genre: string;
  mood?: string;
  duration: number;
  playCount: number;
  favoriteCount: number;
  artwork: TrackArtwork;
  streamUrl?: string;
  streamMirrors?: string[];
  permalink?: string;
  source: "audius" | "local";
  localUrl?: string;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  creator: string;
  creatorHandle: string;
  artwork: TrackArtwork;
  trackCount: number;
  tracks?: Track[];
}

export interface HomeFeedData {
  tracks: Track[];
  underground: Track[];
  playlists: Playlist[];
  karanAujlaTracks: Track[];
  punjabiHindiTracks: Track[];
}

export interface LyricLine {
  time: number;
  text: string;
}

export interface LyricsPayload {
  synced: LyricLine[];
  plain: string | null;
  instrumental: boolean;
  source: "lrclib" | "none";
}

export interface EqBand {
  freq: number;
  label: string;
  gain: number;
}

export type RepeatMode = "off" | "all" | "one";
export type NavTab = "home" | "search" | "library" | "dsp";
