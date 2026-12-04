import { create } from 'zustand';
import { Stop } from '../domain/entities/Stop';
import { IStopRepository } from '../domain/repositories/IStopRepository';

interface AppState {
  user: string | null;
  userId: string | null;
  favoriteStops: Stop[];
  selectedStop: Stop | null;
  login: (username: string, userId?: string) => void;
  logout: () => void;
  setSelectedStop: (stop: Stop | null) => void;
  setFavorites: (stops: Stop[]) => void;
  addStop: (stop: Stop) => void;
  removeStop: (stopId: number) => void;
  loadFavorites: (stopRepository: IStopRepository) => Promise<void>;
  addFavoriteOptimistic: (stop: Stop, stopRepository: IStopRepository) => Promise<void>;
  removeFavoriteOptimistic: (stopId: number, stopRepository: IStopRepository) => Promise<void>;
  updateFavoriteNoteOptimistic: (
    stopId: number,
    note: string,
    stopRepository: IStopRepository
  ) => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
  user: null,
  userId: null,
  favoriteStops: [],
  selectedStop: null,

  login: (username, userId) =>
    set({
      user: username,
      userId: userId ?? username,
    }),

  logout: () =>
    set({
      user: null,
      userId: null,
      favoriteStops: [],
      selectedStop: null,
    }),

  setSelectedStop: (stop) => set({ selectedStop: stop }),

  setFavorites: (stops) => set({ favoriteStops: stops }),

  addStop: (stop) =>
    set((state) => ({
      favoriteStops: [...state.favoriteStops, stop],
    })),

  removeStop: (stopId) =>
    set((state) => ({
      favoriteStops: state.favoriteStops.filter(
        (existingStop) => existingStop.stopId !== stopId
      ),
    })),

  loadFavorites: async (stopRepository) => {
    const activeUserId = get().userId ?? get().user;
    if (!activeUserId) {
      return;
    }
    const stops = await stopRepository.getFavorites(activeUserId);
    set({ favoriteStops: stops });
  },

  addFavoriteOptimistic: async (stop, stopRepository) => {
    const { favoriteStops, user, userId } = get();
    const activeUserId = userId ?? user;
    if (!activeUserId) {
      return;
    }

    const previousStops = favoriteStops;

    // 1. Natychmiastowa aktualizacja UI (0ms opóźnienia)
    set({
      favoriteStops: [
        ...favoriteStops.filter((existingStop) => existingStop.stopId !== stop.stopId),
        stop,
      ],
    });

    try {
      // 2. Asynchroniczny zapis do bazy SQLite w tle
      await stopRepository.saveFavorite(activeUserId, stop);
    } catch (error) {
      // 3. Rollback stanu w przypadku awarii zapisu
      set({ favoriteStops: previousStops });
      console.error('Błąd zapisu do SQLite, cofnięto stan UI:', error);
    }
  },

  removeFavoriteOptimistic: async (stopId, stopRepository) => {
    const { favoriteStops, user, userId } = get();
    const activeUserId = userId ?? user;
    if (!activeUserId) {
      return;
    }

    const previousStops = favoriteStops;

    set({
      favoriteStops: favoriteStops.filter(
        (existingStop) => existingStop.stopId !== stopId
      ),
    });

    try {
      await stopRepository.removeFavorite(activeUserId, stopId);
    } catch (error) {
      set({ favoriteStops: previousStops });
      console.error('Błąd usuwania z SQLite, cofnięto stan UI:', error);
    }
  },

  updateFavoriteNoteOptimistic: async (stopId, note, stopRepository) => {
    const { favoriteStops, user, userId } = get();
    const activeUserId = userId ?? user;
    if (!activeUserId) {
      return;
    }

    const previousStops = favoriteStops;

    set({
      favoriteStops: favoriteStops.map((existingStop) =>
        existingStop.stopId === stopId ? existingStop.withNotes(note) : existingStop
      ),
    });

    try {
      await stopRepository.updateFavoriteNote(activeUserId, stopId, note);
    } catch (error) {
      set({ favoriteStops: previousStops });
      console.error('Błąd aktualizacji notatki w SQLite, cofnięto stan UI:', error);
    }
  },
}));
