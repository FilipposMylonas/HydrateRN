import { create } from 'zustand';
import { FriendGroupModel, LeaderboardEntry } from '../data/models';
import {
  getUserGroups,
  getGroupById,
  createGroup,
  joinGroup,
  getLeaderboard,
} from '../data/database';
import { useUserStore } from './userStore';
import { useChallengeStore } from './challengeStore';

interface GroupState {
  groups: FriendGroupModel[];
  selectedGroup: FriendGroupModel | null;
  leaderboard: LeaderboardEntry[];
  isLoading: boolean;
  loadGroups: () => Promise<void>;
  loadLeaderboard: (challengeId: number) => Promise<void>;
  selectGroup: (group: FriendGroupModel) => void;
  createGroup: (name: string) => Promise<boolean>;
  joinGroup: (inviteCode: string) => Promise<boolean>;
}

export const useGroupStore = create<GroupState>((set, get) => ({
  groups: [],
  selectedGroup: null,
  leaderboard: [],
  isLoading: false,

  loadGroups: async () => {
    try {
      set({ isLoading: true });
      const user = useUserStore.getState().user;
      if (!user) {
        set({ isLoading: false });
        return;
      }

      const groups = await getUserGroups(user.id);
      set({ groups, isLoading: false });
    } catch (error) {
      console.error('Error loading groups:', error);
      set({ isLoading: false });
    }
  },

  loadLeaderboard: async (challengeId: number) => {
    try {
      set({ isLoading: true });
      const selectedGroup = get().selectedGroup;
      const user = useUserStore.getState().user;

      if (!selectedGroup || !user) {
        set({ leaderboard: [], isLoading: false });
        return;
      }

      const leaderboard = await getLeaderboard(selectedGroup.id, challengeId, user.id);
      set({ leaderboard, isLoading: false });
    } catch (error) {
      console.error('Error loading leaderboard:', error);
      set({ leaderboard: [], isLoading: false });
    }
  },

  selectGroup: (group: FriendGroupModel) => {
    set({ selectedGroup: group });
  },

  createGroup: async (name: string) => {
    try {
      set({ isLoading: true });
      const user = useUserStore.getState().user;
      if (!user) {
        set({ isLoading: false });
        return false;
      }

      const newGroup = await createGroup(name, user.id);
      
      // Reload groups
      await get().loadGroups();
      
      // Select the new group
      set({ selectedGroup: newGroup, isLoading: false });
      return true;
    } catch (error) {
      console.error('Error creating group:', error);
      set({ isLoading: false });
      return false;
    }
  },

  joinGroup: async (inviteCode: string) => {
    try {
      set({ isLoading: true });
      const user = useUserStore.getState().user;
      if (!user) {
        set({ isLoading: false });
        return false;
      }

      const group = await joinGroup(user.id, inviteCode);
      
      if (!group) {
        set({ isLoading: false });
        return false;
      }

      // Reload groups
      await get().loadGroups();
      
      // Select the joined group
      set({ selectedGroup: group, isLoading: false });
      return true;
    } catch (error) {
      console.error('Error joining group:', error);
      set({ isLoading: false });
      return false;
    }
  },
}));
