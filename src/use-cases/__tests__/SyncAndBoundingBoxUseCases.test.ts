import { Stop } from '../../domain/entities/Stop';
import { IStopRepository } from '../../domain/repositories/IStopRepository';
import { IZtmApiRepository } from '../../domain/repositories/IZtmApiRepository';
import { Coordinates } from '../../domain/value-objects/Coordinates';
import { GeoBoundingBox } from '../../domain/value-objects/GeoBoundingBox';
import { GetStopsInBoundingBoxUseCase } from '../GetStopsInBoundingBoxUseCase';
import { SyncStopsUseCase } from '../SyncStopsUseCase';

describe('SyncStopsUseCase and GetStopsInBoundingBoxUseCase', () => {
  let mockStopRepository: jest.Mocked<IStopRepository>;
  let mockApiRepository: jest.Mocked<IZtmApiRepository>;

  beforeEach(() => {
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

    mockApiRepository = {
      fetchStopsFromApi: jest.fn(),
      fetchDepartures: jest.fn(),
    };
  });

  describe('SyncStopsUseCase', () => {
    it('returns cached stops from SQLite without calling remote API when cache is populated', async () => {
      const cachedStops = [
        new Stop(2072, 'Dworzec Główny', new Coordinates(54.352, 18.646)),
      ];
      mockStopRepository.getAllStops.mockResolvedValue(cachedStops);

      const syncStopsUseCase = new SyncStopsUseCase(
        mockStopRepository,
        mockApiRepository
      );
      const result = await syncStopsUseCase.execute(false);

      expect(mockStopRepository.initDatabase).toHaveBeenCalledTimes(1);
      expect(mockApiRepository.fetchStopsFromApi).not.toHaveBeenCalled();
      expect(result).toEqual(cachedStops);
    });

    it('fetches stops from ZTM API and persists them when cache is empty or forceRefresh is true', async () => {
      const remoteStops = [
        new Stop(2072, 'Dworzec Główny', new Coordinates(54.352, 18.646)),
      ];
      mockStopRepository.getAllStops.mockResolvedValue([]);
      mockApiRepository.fetchStopsFromApi.mockResolvedValue(remoteStops);

      const syncStopsUseCase = new SyncStopsUseCase(
        mockStopRepository,
        mockApiRepository
      );
      const result = await syncStopsUseCase.execute(false);

      expect(mockApiRepository.fetchStopsFromApi).toHaveBeenCalledTimes(1);
      expect(mockStopRepository.saveStops).toHaveBeenCalledWith(remoteStops);
      expect(result).toEqual(remoteStops);
    });
  });

  describe('GetStopsInBoundingBoxUseCase', () => {
    it('returns empty list without querying SQLite when zoomLevel is below 15', async () => {
      const lowZoomBoundingBox = new GeoBoundingBox(54.3, 54.4, 18.6, 18.7, 14);
      const useCase = new GetStopsInBoundingBoxUseCase(mockStopRepository);

      const result = await useCase.execute(lowZoomBoundingBox);

      expect(result).toEqual([]);
      expect(mockStopRepository.getStopsInBoundingBox).not.toHaveBeenCalled();
    });

    it('queries SQLite bounding box when zoomLevel is at least 15', async () => {
      const validZoomBoundingBox = new GeoBoundingBox(54.3, 54.4, 18.6, 18.7, 15);
      const expectedStops = [
        new Stop(2072, 'Dworzec Główny', new Coordinates(54.352, 18.646)),
      ];
      mockStopRepository.getStopsInBoundingBox.mockResolvedValue(expectedStops);

      const useCase = new GetStopsInBoundingBoxUseCase(mockStopRepository);
      const result = await useCase.execute(validZoomBoundingBox);

      expect(mockStopRepository.getStopsInBoundingBox).toHaveBeenCalledWith(
        validZoomBoundingBox
      );
      expect(result).toEqual(expectedStops);
    });
  });
});
