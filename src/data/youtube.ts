/**
 * Parse a YouTube video ID from common YouTube URL formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://www.youtube.com/live/VIDEO_ID
 * - Fallback to an explicit videoId field if valid
 */
export function extractYouTubeVideoId(url?: string, fallbackId?: string): string | null {
  if (url) {
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.replace(/^www\./, '');

      if (host === 'youtu.be') {
        const id = parsed.pathname.split('/').filter(Boolean)[0];
        if (id) return id;
      }

      if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
        const vParam = parsed.searchParams.get('v');
        if (vParam) return vParam;

        const parts = parsed.pathname.split('/').filter(Boolean);
        if (parts.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(parts[0])) {
          return parts[1];
        }
      }
    } catch {
      // Fall through to regex / fallbackId
    }

    const match = url.match(/(?:v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([a-zA-Z0-9_-]{11})/);
    if (match?.[1]) return match[1];
  }

  if (fallbackId && /^[a-zA-Z0-9_-]{11}$/.test(fallbackId.trim())) {
    return fallbackId.trim();
  }

  return null;
}

export function extractYouTubePlaylistId(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.searchParams.get('list');
  } catch {
    const match = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
    return match?.[1] ?? null;
  }
}

export function buildYouTubeEmbedUrl(
  videoId: string,
  options?: { startSeconds?: number | null; autoplay?: boolean }
): string {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
  });
  if (options?.startSeconds && options.startSeconds > 0) {
    params.set('start', String(Math.floor(options.startSeconds)));
  }
  if (options?.autoplay) {
    params.set('autoplay', '1');
  }
  return `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}

export function buildYouTubeWatchUrl(
  originalUrl: string | undefined,
  videoId: string | null,
  startSeconds?: number | null
): string {
  if (videoId) {
    const base = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
    return startSeconds && startSeconds > 0 ? `${base}&t=${Math.floor(startSeconds)}s` : base;
  }
  return originalUrl || 'https://www.youtube.com';
}

export function parseDurationToSeconds(duration?: string): number {
  if (!duration) return 0;
  const cleaned = duration.trim();
  if (!cleaned) return 0;
  const parts = cleaned.split(':').map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 1) return parts[0];
  return 0;
}

export function formatTotalHours(totalSeconds: number): string {
  if (totalSeconds <= 0) return '0h';
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.round((totalSeconds % 3600) / 60);
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

/**
 * Extracts timestamp hints like "keyword-dense segment starts ~0:27:52 (auto-caption based)"
 */
export function extractSuggestedTimestamp(notes?: string): {
  seconds: number | null;
  label: string | null;
} {
  if (!notes) return { seconds: null, label: null };
  const match = notes.match(/starts\s*~?\s*(\d{1,2}:\d{2}(?::\d{2})?)/i);
  if (!match?.[1]) return { seconds: null, label: null };
  const seconds = parseDurationToSeconds(match[1]);
  return seconds > 0 ? { seconds, label: match[1] } : { seconds: null, label: null };
}

export function formatViewCount(views: number): string {
  if (!Number.isFinite(views) || views <= 0) return '—';
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1)}M`;
  if (views >= 1_000) return `${(views / 1_000).toFixed(1)}K`;
  return String(views);
}
