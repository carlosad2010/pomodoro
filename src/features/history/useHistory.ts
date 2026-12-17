import { useCallback, useState } from 'react';
import { removeKey, STORAGE_KEYS } from '../../lib/storage';
import type { SessionRecord } from '../timer/types';
import { loadHistory, MAX_HISTORY, saveHistory } from './history';

export interface UseHistoryResult {
  sessions: SessionRecord[];
  addSession: (record: SessionRecord) => void;
  clearHistory: () => void;
}

export function useHistory(): UseHistoryResult {
  const [sessions, setSessions] = useState<SessionRecord[]>(loadHistory);

  const addSession = useCallback((record: SessionRecord) => {
    setSessions((previous) => {
      const next = [record, ...previous].slice(0, MAX_HISTORY);
      saveHistory(next);
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setSessions([]);
    removeKey(STORAGE_KEYS.stats);
  }, []);

  return { sessions, addSession, clearHistory };
}
