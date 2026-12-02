import React, { useEffect, useState } from 'react';
import { AlertCircle, ExternalLink, Play, RotateCcw } from 'lucide-react';
import type { NormalizedVideo } from '../types/database';
import { buildYouTubeEmbedUrl, buildYouTubeWatchUrl } from '../data/youtube';

interface YouTubePlayerProps {
  video: NormalizedVideo;
}

export const YouTubePlayer: React.FC<YouTubePlayerProps> = ({ video }) => {
  const [startAt, setStartAt] = useState<number | null>(null);
  const [autoplay, setAutoplay] = useState(false);

  useEffect(() => {
    setStartAt(null);
    setAutoplay(false);
  }, [video.key]);

  const watchUrl = buildYouTubeWatchUrl(video.URL, video.youtubeId, startAt);
  const embedUrl = video.youtubeId
    ? buildYouTubeEmbedUrl(video.youtubeId, { startSeconds: startAt, autoplay })
    : null;

  return (
    <div className="overflow-hidden bg-white sm:rounded-xl sm:border sm:border-slate-200">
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
            <AlertCircle className="h-7 w-7 text-amber-400" />
            <p className="text-sm font-medium text-white">
              Video can&apos;t play here
            </p>
            <a
              href={watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Watch on YouTube
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        )}
      </div>

      {/* Compact single utility strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs sm:border-b-0 sm:border-t">
        <div className="flex flex-wrap items-center gap-2">
          {video.suggestedStartSeconds && video.suggestedStartLabel ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setStartAt(video.suggestedStartSeconds);
                  setAutoplay(true);
                }}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
                  startAt === video.suggestedStartSeconds
                    ? 'bg-blue-700 text-white'
                    : 'bg-blue-50 text-blue-800 hover:bg-blue-100'
                }`}
              >
                <Play className="h-3 w-3" />
                Skip to topic (~{video.suggestedStartLabel})
              </button>
              {startAt !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setStartAt(0);
                    setAutoplay(true);
                  }}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restart
                </button>
              )}
            </>
          ) : (
            <span className="truncate text-slate-500">{video.Channel}</span>
          )}
        </div>

        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[32px] items-center gap-1 font-medium text-slate-700 hover:text-blue-700"
        >
          Open in YouTube
          <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
        </a>
      </div>
    </div>
  );
};
