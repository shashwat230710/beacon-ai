import { useState, useEffect, useCallback, useRef } from 'react';
import { LiveNewsItem, LiveNewsResponse } from '../types';
import { extractApiErrorMessage } from '../services/apiError';

const POLL_INTERVAL_MS = 60_000;

export interface UseLiveNewsState {
  items: LiveNewsItem[];
  activeSources: string[];
  fetchedAt: string | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  autoUpdate: boolean;
  secondsUntilNext: number;
  toggleAutoUpdate: () => void;
  refreshNow: () => Promise<void>;
}

export function useLiveNews(): UseLiveNewsState {
  const [items, setItems] = useState<LiveNewsItem[]>([]);
  const [activeSources, setActiveSources] = useState<string[]>([]);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [autoUpdate, setAutoUpdate] = useState<boolean>(true);
  const [secondsUntilNext, setSecondsUntilNext] = useState<number>(POLL_INTERVAL_MS / 1000);

  const mountedRef = useRef(true);

  const loadFeed = useCallback(async (force = false) => {
    if (force) {
      setRefreshing(true);
    }
    try {
      const response = await fetch(force ? '/api/live-news?refresh=1' : '/api/live-news', {
        headers: { Accept: 'application/json' },
      });
      const payload = (await response.json().catch(() => ({}))) as Partial<LiveNewsResponse> & {
        error?: unknown;
      };
      if (!mountedRef.current) return;

      if (!response.ok || !Array.isArray(payload.items)) {
        setError(
          extractApiErrorMessage(
            payload.error,
            `Live wire temporarily unavailable (${response.status}).`
          )
        );
      } else {
        setItems(payload.items);
        setActiveSources(Array.isArray(payload.active_sources) ? payload.active_sources : []);
        setFetchedAt(
          typeof payload.fetched_at === 'string' ? payload.fetched_at : new Date().toISOString()
        );
        setError(null);
        setSecondsUntilNext(POLL_INTERVAL_MS / 1000);
      }
    } catch {
      if (!mountedRef.current) return;
      setError('Unable to reach live newsroom wire.');
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    loadFeed(false);
    return () => {
      mountedRef.current = false;
    };
  }, [loadFeed]);

  // Real background polling + 1s countdown ticker
  useEffect(() => {
    if (!autoUpdate) return;
    const interval = window.setInterval(() => {
      setSecondsUntilNext((prev) => {
        if (prev <= 1) {
          void loadFeed(true);
          return POLL_INTERVAL_MS / 1000;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [autoUpdate, loadFeed]);

  const toggleAutoUpdate = useCallback(() => {
    setAutoUpdate((prev) => !prev);
  }, []);

  const refreshNow = useCallback(async () => {
    await loadFeed(true);
  }, [loadFeed]);

  return {
    items,
    activeSources,
    fetchedAt,
    loading,
    refreshing,
    error,
    autoUpdate,
    secondsUntilNext,
    toggleAutoUpdate,
    refreshNow,
  };
}
