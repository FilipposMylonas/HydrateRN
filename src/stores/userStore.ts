import { create } from 'zustand';
import { UserModel, UserProfile } from '../data/models';
import {
  getCurrentUser,
  createUser,
  updateUserProfile,
  updateUserName,
  completeOnboarding,
  needsOnboarding as checkNeedsOnboarding,
  getUserProfile,
} from '../data/database';
import { calculatePersonalizedHydration } from '../core/utils/hydrationCalculator';

interface UserState {
  user: UserModel | null;
  personalizedHydration: ReturnType<typeof calculatePersonalizedHydration> | null;
  initialize: () => Promise<void>;
  updateProfile: (profile: UserProfile) => Promise<void>;
  updateName: (name: string) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  needsOnboarding: boolean;
  setGoal: (challengeId: number, goal: number) => Promise<void>;
}

export const useUserStore = create<UserState>((set, get) => ({
  user: null,
  personalizedHydration: null,
  needsOnboarding: true,

  initialize: async () => {
    try {
      let user = await getCurrentUser();
      
      if (!user) {
        // Create default user if none exists
        const defaultProfile: UserProfile = {
          name: 'User',
          height: 170,
          weight: 70,
          age: 25,
          gender: 'other',
          activityLevel: 'moderate',
        };
        user = await createUser(defaultProfile);
      }

      const profile = await getUserProfile(user.id);
      if (profile) {
        const hydration = calculatePersonalizedHydration({
          ...profile,
          name: user.name,
        });
        set({ personalizedHydration: hydration });
      }

      const needsOnboarding = await checkNeedsOnboarding(user.id);

      set({ user, needsOnboarding });
    } catch (error) {
      console.error('Error initializing user:', error);
    }
  },

  updateProfile: async (profile: UserProfile) => {
    const user = get().user;
    if (!user) return;

    await updateUserProfile(user.id, profile);
    
    const hydration = calculatePersonalizedHydration(profile);
    set({ personalizedHydration: hydration });

    // Reload user to get updated data
    const updatedUser = await getCurrentUser();
    if (updatedUser) {
      set({ user: updatedUser });
    }
  },

  updateName: async (name: string) => {
    const user = get().user;
    if (!user) return;

    await updateUserName(user.id, name);
    
    const updatedUser = await getCurrentUser();
    if (updatedUser) {
      set({ user: updatedUser });
    }
  },

  completeOnboarding: async () => {
    const user = get().user;
    if (!user) return;

    await completeOnboarding(user.id);
    set({ needsOnboarding: false });
  },

  setGoal: async (challengeId: number, goal: number) => {
    // Update goal via challengeStore
    const { useChallengeStore } = await import('./challengeStore');
    await useChallengeStore.getState().updateGoal(challengeId, goal);
  },
}));
