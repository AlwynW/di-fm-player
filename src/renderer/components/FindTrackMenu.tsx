import { useEffect, useRef, useState } from "react";
import { difm } from "../lib/difm";
import type { TrackInfo } from "../types";

const TRACK_SERVICES: Record<string, (q: string) => string> = {
  spotify: (q) => `https://open.spotify.com/search/${q}`,
  youtube: (q) => `https://www.youtube.com/results?search_query=${q}`,
  apple: (q) => `https://music.apple.com/us/search?term=${q}`,
  tidal: (q) => `https://listen.tidal.com/search?q=${q}`,
  soundcloud: (q) => `https://soundcloud.com/search/sounds?q=${q}`,
};

interface FindTrackMenuProps {
  track: TrackInfo | null;
  compact?: boolean;
}

export function FindTrackMenu({ track, compact = false }: FindTrackMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!track) setOpen(false);
  }, [track]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        btnRef.current &&
        !btnRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const openService = (service: string) => {
    if (!track) return;
    const build = TRACK_SERVICES[service];
    if (build) {
      const query = encodeURIComponent(
        `${track.artist} ${track.title}`.trim(),
      );
      difm.openExternal(build(query));
    }
    setOpen(false);
  };

  return (
    <div className="relative shrink-0 self-center">
      <button
        ref={btnRef}
        type="button"
        title="Find this track"
        disabled={!track}
        onClick={(e) => {
          e.stopPropagation();
          if (!track) return;
          setOpen((o) => !o);
        }}
        className="grid h-7 w-7 place-items-center rounded text-faint transition hover:bg-hover hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-faint"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      </button>

      {open && track && (
        compact ? (
          <div
            ref={menuRef}
            className="no-drag absolute right-full top-1/2 z-20 mr-1 flex -translate-y-1/2 items-center gap-1 rounded-lg border border-line bg-surface p-1.5 shadow-xl shadow-black/30"
          >
            <ServiceIcon service="spotify" label="Spotify" onSelect={openService}>
              <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.6 14.43a.62.62 0 0 1-.86.21c-2.35-1.44-5.3-1.76-8.79-.96a.62.62 0 1 1-.28-1.21c3.81-.87 7.08-.5 9.72 1.11.3.18.39.56.21.85zm1.23-2.74a.78.78 0 0 1-1.07.26c-2.69-1.65-6.79-2.13-9.97-1.17a.78.78 0 1 1-.45-1.49c3.63-1.1 8.15-.56 11.24 1.33.36.22.48.7.25 1.07zm.1-2.85C14.83 8.94 9.5 8.76 6.42 9.7a.94.94 0 1 1-.54-1.8c3.54-1.07 9.42-.86 13.13 1.34a.94.94 0 0 1-.96 1.62z" />
            </ServiceIcon>
            <ServiceIcon service="youtube" label="YouTube" onSelect={openService}>
              <path d="M23 12s0-3.2-.4-4.7a2.5 2.5 0 0 0-1.77-1.77C19.27 5.1 12 5.1 12 5.1s-7.27 0-8.83.43A2.5 2.5 0 0 0 1.4 7.3 26 26 0 0 0 1 12a26 26 0 0 0 .4 4.7 2.5 2.5 0 0 0 1.77 1.77C4.73 18.9 12 18.9 12 18.9s7.27 0 8.83-.43a2.5 2.5 0 0 0 1.77-1.77C23 15.2 23 12 23 12zM9.75 15.02V8.98L15.5 12z" />
            </ServiceIcon>
            <ServiceIcon service="apple" label="Apple Music" onSelect={openService}>
              <path d="M9 17.5V7l11-2v9.5a2.5 2.5 0 1 1-1.5-2.29V6.8L10.5 8.3v10.2A2.5 2.5 0 1 1 9 16.2z" />
            </ServiceIcon>
            <ServiceIcon service="tidal" label="Tidal" onSelect={openService}>
              <path d="m6 6 3 3-3 3-3-3 3-3zm6 0 3 3-3 3-3-3 3-3zm6 0 3 3-3 3-3-3 3-3zm-6 6 3 3-3 3-3-3 3-3z" />
            </ServiceIcon>
            <ServiceIcon service="soundcloud" label="SoundCloud" onSelect={openService}>
              <path d="M1.175 12.225c-.051 0-.094.046-.101.1l-.233 2.154.233 2.105c.007.058.05.094.101.094s.094-.036.101-.094l.232-2.105-.232-2.154c-.007-.054-.05-.1-.101-.1zm1.86 1.113c-.051 0-.09.041-.098.093l-.224 2.225.224 2.231c.008.052.047.093.098.093.051 0 .09-.041.098-.093l.224-2.231-.224-2.225c-.008-.052-.047-.093-.098-.093zm1.919-.993c-.053 0-.097.042-.105.095l-.226 3.218.226 2.218c.008.053.052.095.105.095.053 0 .097-.042.105-.095l.257-2.218-.257-3.218c-.008-.053-.052-.095-.105-.095zm1.975-.404c-.055 0-.099.043-.107.098l-.215 3.622.215 2.117c.008.055.052.098.107.098.055 0 .099-.043.107-.098l.245-2.117-.245-3.622c-.008-.055-.052-.098-.107-.098zm2.051-.279c-.058 0-.104.046-.112.104l-.203 3.901.203 2.075c.008.058.054.104.112.104.058 0 .104-.046.112-.104l.231-2.075-.231-3.901c-.008-.058-.054-.104-.112-.104zm2.119.161c-.062 0-.112.05-.12.112l-.186 3.74.186 2.029c.008.062.058.112.12.112.062 0 .112-.05.12-.112l.211-2.029-.211-3.74c-.008-.062-.058-.112-.12-.112zm2.178.405c-.065 0-.118.052-.127.117l-.168 3.335.168 2.008c.009.065.062.117.127.117.065 0 .118-.052.127-.117l.191-2.008-.191-3.335c-.009-.065-.062-.117-.127-.117zm2.222.602c-.068 0-.124.056-.133.124l-.151 2.733.151 1.981c.009.068.065.124.133.124.068 0 .124-.056.133-.124l.172-1.981-.172-2.733c-.009-.068-.065-.124-.133-.124zm2.247 1.021c-.072 0-.131.059-.141.131l-.134 1.712.134 1.953c.01.072.069.131.141.131.072 0 .131-.059.141-.131l.154-1.953-.154-1.712c-.01-.072-.069-.131-.141-.131zm2.253 2.132c-.075 0-.136.061-.145.136l-.121.421.121 1.889c.009.075.07.136.145.136.075 0 .136-.061.145-.136l.138-1.889-.138-.421c-.009-.075-.07-.136-.145-.136zm3.722-1.016c-.34 0-.658.129-.898.359-.241-.615-.835-1.058-1.532-1.058-.234 0-.459.051-.664.144V5.769C17.077 4.792 16.285 4 15.308 4c-.977 0-1.769.792-1.769 1.769v8.201c0 .045.037.082.082.082h9.451c1.069 0 1.936-.867 1.936-1.936 0-1.069-.867-1.936-1.936-1.936z" />
            </ServiceIcon>
          </div>
        ) : (
          <div
            ref={menuRef}
            className="absolute right-0 top-9 z-20 w-44 overflow-hidden rounded-lg border border-line bg-surface shadow-xl shadow-black/30"
          >
            <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-faint">
              Find track on
            </div>
            <ServiceButton service="spotify" label="Spotify" onSelect={openService}>
              <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.6 14.43a.62.62 0 0 1-.86.21c-2.35-1.44-5.3-1.76-8.79-.96a.62.62 0 1 1-.28-1.21c3.81-.87 7.08-.5 9.72 1.11.3.18.39.56.21.85zm1.23-2.74a.78.78 0 0 1-1.07.26c-2.69-1.65-6.79-2.13-9.97-1.17a.78.78 0 1 1-.45-1.49c3.63-1.1 8.15-.56 11.24 1.33.36.22.48.7.25 1.07zm.1-2.85C14.83 8.94 9.5 8.76 6.42 9.7a.94.94 0 1 1-.54-1.8c3.54-1.07 9.42-.86 13.13 1.34a.94.94 0 0 1-.96 1.62z" />
            </ServiceButton>
            <ServiceButton service="youtube" label="YouTube" onSelect={openService}>
              <path d="M23 12s0-3.2-.4-4.7a2.5 2.5 0 0 0-1.77-1.77C19.27 5.1 12 5.1 12 5.1s-7.27 0-8.83.43A2.5 2.5 0 0 0 1.4 7.3 26 26 0 0 0 1 12a26 26 0 0 0 .4 4.7 2.5 2.5 0 0 0 1.77 1.77C4.73 18.9 12 18.9 12 18.9s7.27 0 8.83-.43a2.5 2.5 0 0 0 1.77-1.77C23 15.2 23 12 23 12zM9.75 15.02V8.98L15.5 12z" />
            </ServiceButton>
            <ServiceButton service="apple" label="Apple Music" onSelect={openService}>
              <path d="M9 17.5V7l11-2v9.5a2.5 2.5 0 1 1-1.5-2.29V6.8L10.5 8.3v10.2A2.5 2.5 0 1 1 9 16.2z" />
            </ServiceButton>
            <ServiceButton service="tidal" label="Tidal" onSelect={openService}>
              <path d="m6 6 3 3-3 3-3-3 3-3zm6 0 3 3-3 3-3-3 3-3zm6 0 3 3-3 3-3-3 3-3zm-6 6 3 3-3 3-3-3 3-3z" />
            </ServiceButton>
            <ServiceButton service="soundcloud" label="SoundCloud" onSelect={openService}>
              <path d="M1.175 12.225c-.051 0-.094.046-.101.1l-.233 2.154.233 2.105c.007.058.05.094.101.094s.094-.036.101-.094l.232-2.105-.232-2.154c-.007-.054-.05-.1-.101-.1zm1.86 1.113c-.051 0-.09.041-.098.093l-.224 2.225.224 2.231c.008.052.047.093.098.093.051 0 .09-.041.098-.093l.224-2.231-.224-2.225c-.008-.052-.047-.093-.098-.093zm1.919-.993c-.053 0-.097.042-.105.095l-.226 3.218.226 2.218c.008.053.052.095.105.095.053 0 .097-.042.105-.095l.257-2.218-.257-3.218c-.008-.053-.052-.095-.105-.095zm1.975-.404c-.055 0-.099.043-.107.098l-.215 3.622.215 2.117c.008.055.052.098.107.098.055 0 .099-.043.107-.098l.245-2.117-.245-3.622c-.008-.055-.052-.098-.107-.098zm2.051-.279c-.058 0-.104.046-.112.104l-.203 3.901.203 2.075c.008.058.054.104.112.104.058 0 .104-.046.112-.104l.231-2.075-.231-3.901c-.008-.058-.054-.104-.112-.104zm2.119.161c-.062 0-.112.05-.12.112l-.186 3.74.186 2.029c.008.062.058.112.12.112.062 0 .112-.05.12-.112l.211-2.029-.211-3.74c-.008-.062-.058-.112-.12-.112zm2.178.405c-.065 0-.118.052-.127.117l-.168 3.335.168 2.008c.009.065.062.117.127.117.065 0 .118-.052.127-.117l.191-2.008-.191-3.335c-.009-.065-.062-.117-.127-.117zm2.222.602c-.068 0-.124.056-.133.124l-.151 2.733.151 1.981c.009.068.065.124.133.124.068 0 .124-.056.133-.124l.172-1.981-.172-2.733c-.009-.068-.065-.124-.133-.124zm2.247 1.021c-.072 0-.131.059-.141.131l-.134 1.712.134 1.953c.01.072.069.131.141.131.072 0 .131-.059.141-.131l.154-1.953-.154-1.712c-.01-.072-.069-.131-.141-.131zm2.253 2.132c-.075 0-.136.061-.145.136l-.121.421.121 1.889c.009.075.07.136.145.136.075 0 .136-.061.145-.136l.138-1.889-.138-.421c-.009-.075-.07-.136-.145-.136zm3.722-1.016c-.34 0-.658.129-.898.359-.241-.615-.835-1.058-1.532-1.058-.234 0-.459.051-.664.144V5.769C17.077 4.792 16.285 4 15.308 4c-.977 0-1.769.792-1.769 1.769v8.201c0 .045.037.082.082.082h9.451c1.069 0 1.936-.867 1.936-1.936 0-1.069-.867-1.936-1.936-1.936z" />
            </ServiceButton>
          </div>
        )
      )}
    </div>
  );
}

function ServiceButton({
  service,
  label,
  onSelect,
  children,
}: {
  service: string;
  label: string;
  onSelect: (s: string) => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(service)}
      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-fg hover:bg-hover"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
        {children}
      </svg>
      {label}
    </button>
  );
}

function ServiceIcon({
  service,
  label,
  onSelect,
  children,
}: {
  service: string;
  label: string;
  onSelect: (s: string) => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      onClick={() => onSelect(service)}
      className="grid h-7 w-7 place-items-center rounded text-faint transition hover:bg-hover hover:text-fg"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        {children}
      </svg>
    </button>
  );
}
