import { create } from 'zustand';
import { EntryModel } from '../data/models';
import {
  createEntry,
  getUserEntries,
  getTodayEntries,
  getEntriesByChallenge,
} from '../data/database';
import { useUserStore } from './userStore';
import { useChallengeStore } from './challengeStore';

interface EntryState {
  entries: EntryModel[];
  todayEntries: EntryModel[];
  recentEntries: EntryModel[];
  isLogging: boolean;
  loadRecentEntries: () => Promise<void>;
  loadTodayEntries: () => Promise<void>;
  logEntry: (
    challengeId: number,
    amount: number,
    photoPath?: string,
    note?: string
  ) => Promise<boolean>;
}

export const useEntryStore = create<EntryState>((set) => ({
  entries: [],
  todayEntries: [],
  recentEntries: [],
  isLogging: false,

  loadRecentEntries: async () => {
    try {
      const user = useUserStore.getState().user;
      if (!user) return;

      const entries = await getUserEntries(user.id, 20);
      set({ recentEntries: entries });
    } catch (error) {
      console.error('Error loading recent entries:', error);
    }
  },

  loadTodayEntries: async () => {
    try {
      const user = useUserStore.getState().user;
      if (!user) return;

      const entries = await getTodayEntries(user.id);
      set({ todayEntries: entries });
    } catch (error) {
      console.error('Error loading today entries:', error);
    }
  },

  logEntry: async (
    challengeId: number,
    amount: number,
    photoPath?: string,
    note?: string
  ): Promise<boolean> => {
    try {
      const user = useUserStore.getState().user;
      if (!user) return false;

      set({ isLogging: true });

      await createEntry(user.id, challengeId, amount, photoPath, note);

      // Reload entries and progress
      await Promise.all([
        useEntryStore.getState().loadTodayEntries(),
        useEntryStore.getState().loadRecentEntries(),
        useChallengeStore.getState().loadDailyProgress(),
      ]);

      set({ isLogging: false });
      return true;
    } catch (error) {
      console.error('Error logging entry:', error);
      set({ isLogging: false });
      return false;
    }
  },
}));
