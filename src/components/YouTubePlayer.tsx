import React, { useEffect, useState } from 'react';
import { ExternalLink, ListVideo, Play, RotateCcw, AlertCircle } from 'lucide-react';
import type { NormalizedVideo } from '../types/database';
import { buildYouTubeEmbedUrl, buildYouTubeWatchUrl } from '../data/youtube';

interface YouTubePlayerProps {
  video: NormalizedVideo;
}

export const YouTubePlayer: React.FC<YouTubePlayerProps> = ({ video }) => {
  const [startAt, setStartAt] = useState<number | null>(null);
  const [autoplay, setAutoplay] = useState(false);

  // Reset custom start time whenever the active video changes
  useEffect(() => {
    setStartAt(null);
    setAutoplay(false);
  }, [video.key]);

  const watchUrl = buildYouTubeWatchUrl(video.URL, video.youtubeId, startAt);
  const embedUrl = video.youtubeId
    ? buildYouTubeEmbedUrl(video.youtubeId, { startSeconds: startAt, autoplay })
    : null;

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
      <div className="relative aspect-video w-full bg-slate-950">
        {embedUrl ? (
          <iframe
            key={`${video.key}-${startAt ?? 0}-${autoplay ? 1 : 0}`}
            src={embedUrl}
            title={video.Video_Title}
            className="h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-slate-200">
            <AlertCircle className="h-8 w-8 text-amber-400" />
            <div className="max-w-md space-y-1">
              <p className="text-sm font-medium text-white">
                Embedded player unavailable for this URL format
              </p>
              <p className="text-xs text-slate-400">
                Open the lecture directly on YouTube using the link below.
              </p>
            </div>
            <a
              href={watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Open on YouTube
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        )}
      </div>

      {/* Player utility bar: fallback link, segment jump, playlist link */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {video.suggestedStartSeconds && video.suggestedStartLabel && (
            <>
              <button
                type="button"
                onClick={() => {
                  setStartAt(video.suggestedStartSeconds);
                  setAutoplay(true);
                }}
                className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-medium transition-colors ${
                  startAt === video.suggestedStartSeconds
                    ? 'border-blue-600 bg-blue-700 text-white'
                    : 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                }`}
                title="Detected from Nepali auto-captions in JSON Notes"
              >
                <Play className="h-3 w-3" />
                Jump to topic segment (~{video.suggestedStartLabel})
              </button>
              {startAt !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setStartAt(0);
                    setAutoplay(true);
                  }}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3 w-3" />
                  From start
                </button>
              )}
            </>
          )}

          {video.Playlist_URL && (
            <a
              href={video.Playlist_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 py-1 text-slate-700 hover:border-slate-300 hover:text-slate-900"
            >
              <ListVideo className="h-3.5 w-3.5 text-slate-500" />
              <span className="max-w-[220px] truncate">
                Playlist: {video.Playlist_Title || 'Open playlist'}
              </span>
              <ExternalLink className="h-3 w-3 text-slate-400" />
            </a>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-slate-500 sm:inline">
            Embed blocked by uploader?
          </span>
          <a
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-800 hover:bg-slate-100"
          >
            Watch on YouTube
            <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
          </a>
        </div>
      </div>
    </div>
  );
};
