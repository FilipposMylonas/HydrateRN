import { create } from 'zustand';
import { ChallengeModel, DailyProgress } from '../data/models';
import {
  getAllChallenges,
  getChallengeByTypeId,
  updateChallengeGoal,
  getAllDailyProgress,
  getDailyProgress,
} from '../data/database';
import { useUserStore } from './userStore';

interface ChallengeState {
  challenges: ChallengeModel[];
  dailyProgress: DailyProgress[];
  loadChallenges: () => Promise<void>;
  loadDailyProgress: () => Promise<void>;
  updateGoal: (challengeId: number, dailyGoal: number) => Promise<void>;
}

export const useChallengeStore = create<ChallengeState>((set) => ({
  challenges: [],
  dailyProgress: [],

  loadChallenges: async () => {
    try {
      const challenges = await getAllChallenges();
      set({ challenges });
    } catch (error) {
      console.error('Error loading challenges:', error);
    }
  },

  loadDailyProgress: async () => {
    try {
      const user = useUserStore.getState().user;
      if (!user) return;

      const progress = await getAllDailyProgress(user.id);
      set({ dailyProgress: progress });
    } catch (error) {
      console.error('Error loading daily progress:', error);
    }
  },

  updateGoal: async (challengeId: number, dailyGoal: number) => {
    try {
      await updateChallengeGoal(challengeId, dailyGoal);
      
      // Reload challenges and progress
      await Promise.all([
        useChallengeStore.getState().loadChallenges(),
        useChallengeStore.getState().loadDailyProgress(),
      ]);
    } catch (error) {
      console.error('Error updating goal:', error);
      throw error;
    }
  },
}));
