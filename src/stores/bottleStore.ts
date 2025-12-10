import { create } from 'zustand';
import { BottleSettings } from '../data/models';
import {
  getBottleSettings,
  updateBottleSettings,
  clearBottleSettings,
} from '../data/database';
import { useUserStore } from './userStore';

interface BottleState extends BottleSettings {
  loadSettings: () => Promise<void>;
  setVolume: (volumeMl: number, presetId: string) => Promise<void>;
  setCustomVolume: (volumeMl: number) => Promise<void>;
  clearSettings: () => Promise<void>;
}

export const useBottleStore = create<BottleState>((set) => ({
  volumeMl: null,
  presetId: null,
  hasBeenSet: false,

  loadSettings: async () => {
    try {
      const user = useUserStore.getState().user;
      if (!user) return;

      const settings = await getBottleSettings(user.id);
      set(settings);
    } catch (error) {
      console.error('Error loading bottle settings:', error);
    }
  },

  setVolume: async (volumeMl: number, presetId: string) => {
    try {
      const user = useUserStore.getState().user;
      if (!user) return;

      await updateBottleSettings(user.id, volumeMl, presetId);
      set({
        volumeMl,
        presetId: presetId as any,
        hasBeenSet: true,
      });
    } catch (error) {
      console.error('Error setting volume:', error);
    }
  },

  setCustomVolume: async (volumeMl: number) => {
    try {
      const user = useUserStore.getState().user;
      if (!user) return;

      await updateBottleSettings(user.id, volumeMl, 'custom');
      set({
        volumeMl,
        presetId: 'custom',
        hasBeenSet: true,
      });
    } catch (error) {
      console.error('Error setting custom volume:', error);
    }
  },

  clearSettings: async () => {
    try {
      const user = useUserStore.getState().user;
      if (!user) return;

      await clearBottleSettings(user.id);
      set({
        volumeMl: null,
        presetId: null,
        hasBeenSet: false,
      });
    } catch (error) {
      console.error('Error clearing settings:', error);
    }
  },
}));
