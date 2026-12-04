import { Stop } from '../../domain/entities/Stop';
import { IStopRepository } from '../../domain/repositories/IStopRepository';
import { Coordinates } from '../../domain/value-objects/Coordinates';
import { useStore } from '../useStore';

describe('Zustand Store: useStore with Optimistic UI', () => {
  let mockStopRepository: jest.Mocked<IStopRepository>;
  const sampleStop = new Stop(
    2072,
    'Dworzec Główny',
    new Coordinates(54.352, 18.646)
  );

  beforeEach(() => {
    useStore.getState().logout();
    mockStopRepository = {
      initDatabase: jest.fn(),
      getAllStops: jest.fn(),
      saveStops: jest.fn(),
      getStopsInBoundingBox: jest.fn(),
      getFavorites: jest.fn(),
      saveFavorite: jest.fn(),
      removeFavorite: jest.fn(),
      updateFavoriteNote: jest.fn(),
    };
  });

  it('logs in user, loads persisted favorites, and clears state on logout', async () => {
    mockStopRepository.getFavorites.mockResolvedValue([sampleStop]);

    useStore.getState().login('jan', 'user-1');
    await useStore.getState().loadFavorites(mockStopRepository);

    expect(mockStopRepository.getFavorites).toHaveBeenCalledWith('user-1');
    expect(useStore.getState().favoriteStops).toHaveLength(1);

    useStore.getState().logout();
    expect(useStore.getState().user).toBeNull();
    expect(useStore.getState().userId).toBeNull();
    expect(useStore.getState().favoriteStops).toEqual([]);
  });

  it('adds favorite immediately via Optimistic UI and rolls back on SQLite failure', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    useStore.getState().login('jan', 'user-1');

    mockStopRepository.saveFavorite.mockRejectedValueOnce(new Error('SQLite disk error'));
    await useStore.getState().addFavoriteOptimistic(sampleStop, mockStopRepository);

    expect(useStore.getState().favoriteStops).toEqual([]);
    expect(consoleErrorSpy).toHaveBeenCalled();

    mockStopRepository.saveFavorite.mockResolvedValueOnce();
    await useStore.getState().addFavoriteOptimistic(sampleStop, mockStopRepository);

    expect(useStore.getState().favoriteStops).toHaveLength(1);
    consoleErrorSpy.mockRestore();
  });

  it('removes favorite optimistically and rolls back on SQLite error', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    useStore.getState().login('jan', 'user-1');
    useStore.getState().setFavorites([sampleStop]);

    mockStopRepository.removeFavorite.mockRejectedValueOnce(new Error('SQLite delete error'));
    await useStore.getState().removeFavoriteOptimistic(2072, mockStopRepository);

    expect(useStore.getState().favoriteStops).toHaveLength(1);

    mockStopRepository.removeFavorite.mockResolvedValueOnce();
    await useStore.getState().removeFavoriteOptimistic(2072, mockStopRepository);

    expect(useStore.getState().favoriteStops).toHaveLength(0);
    consoleErrorSpy.mockRestore();
  });

  it('updates favorite note optimistically and rolls back on SQLite error', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    useStore.getState().login('jan', 'user-1');
    useStore.getState().setFavorites([sampleStop]);

    mockStopRepository.updateFavoriteNote.mockRejectedValueOnce(new Error('SQLite update error'));
    await useStore
      .getState()
      .updateFavoriteNoteOptimistic(2072, 'Peron 2', mockStopRepository);

    expect(useStore.getState().favoriteStops[0].notes).toBeUndefined();

    mockStopRepository.updateFavoriteNote.mockResolvedValueOnce();
    await useStore
      .getState()
      .updateFavoriteNoteOptimistic(2072, 'Peron 2', mockStopRepository);

    expect(useStore.getState().favoriteStops[0].notes).toBe('Peron 2');
    consoleErrorSpy.mockRestore();
  });
});
