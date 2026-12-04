import React, { useMemo, useState } from 'react';
import { ExternalLink, ListVideo, Search, Tv, X } from 'lucide-react';
import { useLearning } from '../context/LearningContext';

interface ChannelsPlaylistsModalProps {
  initialTab?: 'channels' | 'playlists';
  onClose: () => void;
}

export const ChannelsPlaylistsModal: React.FC<ChannelsPlaylistsModalProps> = ({
  initialTab = 'channels',
  onClose,
}) => {
  const { db } = useLearning();
  const [tab, setTab] = useState<'channels' | 'playlists'>(initialTab);
  const [query, setQuery] = useState('');

  const filteredChannels = useMemo(() => {
    if (!db) return [];
    const q = query.trim().toLowerCase();
    if (!q) return db.channels;
    return db.channels.filter((c) => c.channel_name.toLowerCase().includes(q));
  }, [db, query]);

  const filteredPlaylists = useMemo(() => {
    if (!db) return [];
    const q = query.trim().toLowerCase();
    if (!q) return db.playlists;
    return db.playlists.filter(
      (p) =>
        p.title.toLowerCase().includes(q) || p.channelName.toLowerCase().includes(q)
    );
  }, [db, query]);

  if (!db) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Curated YouTube Channels & Playlists
            </h3>
            <p className="text-xs text-slate-500">
              {db.channels.length} channels and {db.playlists.length} playlists indexed across all papers
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-2.5">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setTab('channels')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                tab === 'channels'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Tv className="h-3.5 w-3.5" />
              Channels ({db.channels.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('playlists')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                tab === 'playlists'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <ListVideo className="h-3.5 w-3.5" />
              Playlists ({db.playlists.length})
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${tab}...`}
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {tab === 'channels' ? (
            filteredChannels.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No channels match "{query}".
              </div>
            ) : (
              filteredChannels.map((ch) => (
                <div
                  key={ch.channel_id}
                  className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-900">
                      {ch.channel_name}
                    </div>
                    <div className="font-mono text-xs text-slate-500">
                      {ch.video_count} mapped video{ch.video_count === 1 ? '' : 's'}
                    </div>
                  </div>
                  <a
                    href={ch.channel_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    YouTube Channel
                    <ExternalLink className="h-3 w-3 text-slate-400" />
                  </a>
                </div>
              ))
            )
          ) : filteredPlaylists.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No playlists match "{query}".
            </div>
          ) : (
            filteredPlaylists.map((pl) => (
              <div
                key={pl.url}
                className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-slate-900">
                    {pl.title}
                  </div>
                  <div className="text-xs text-slate-500">
                    {pl.channelName} ·{' '}
                    <span className="font-mono">{pl.videoCount} mapped videos</span>
                  </div>
                </div>
                <a
                  href={pl.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Open Playlist
                  <ExternalLink className="h-3 w-3 text-slate-400" />
                </a>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
