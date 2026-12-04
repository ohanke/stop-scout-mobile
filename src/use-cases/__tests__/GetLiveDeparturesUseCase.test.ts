import { Departure } from '../../domain/entities/Departure';
import { IZtmApiRepository } from '../../domain/repositories/IZtmApiRepository';
import { GetLiveDeparturesUseCase } from '../GetLiveDeparturesUseCase';

describe('GetLiveDeparturesUseCase', () => {
  let mockApiRepository: jest.Mocked<IZtmApiRepository>;
  let getLiveDeparturesUseCase: GetLiveDeparturesUseCase;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-10-15T12:00:00'));

    mockApiRepository = {
      fetchStopsFromApi: jest.fn(),
      fetchDepartures: jest.fn(),
    };

    getLiveDeparturesUseCase = new GetLiveDeparturesUseCase(mockApiRepository);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('odrzuca kursy starsze niż 2 minuty, a zachowuje te z ostatnich 2 minut i przyszłe', async () => {
    const rawDepartures: Departure[] = [
      new Departure('1', 2, 'Jelitkowo', '11:57', undefined, 0),
      new Departure('2', 6, 'Łostowice', '11:58', undefined, 0),
      new Departure('3', 9, 'Strzyża', '11:59', undefined, 0),
      new Departure('4', 10177, 'Migowo', '12:05', undefined, 0),
    ];

    mockApiRepository.fetchDepartures.mockResolvedValue(rawDepartures);

    const filteredDepartures = await getLiveDeparturesUseCase.execute(2072);

    expect(mockApiRepository.fetchDepartures).toHaveBeenCalledWith(2072);
    expect(filteredDepartures).toHaveLength(3);
    expect(filteredDepartures.map((departure) => departure.routeNumber.value)).toEqual([
      '6',
      '9',
      '177',
    ]);
  });

  it('daje priorytet estimatedTime przed theoreticalTime przy sprawdzaniu reguły 2 minut', async () => {
    const rawDepartures: Departure[] = [
      new Departure('1', 8, 'Stogi', '11:55', '12:03', 480),
    ];

    mockApiRepository.fetchDepartures.mockResolvedValue(rawDepartures);

    const filteredDepartures = await getLiveDeparturesUseCase.execute(2072);
    expect(filteredDepartures).toHaveLength(1);
    expect(filteredDepartures[0].routeNumber.value).toBe('8');
  });

  it('obsługuje format ISO-8601 UTC dla czasów odjazdów z API ZTM', async () => {
    const currentTimestamp = Date.now();
    const threeMinutesAgoIso = new Date(currentTimestamp - 3 * 60 * 1000).toISOString();
    const fiveMinutesAheadIso = new Date(currentTimestamp + 5 * 60 * 1000).toISOString();

    const rawDepartures: Departure[] = [
      new Departure('1', 12, 'Ujeścisko', threeMinutesAgoIso, undefined, 0),
      new Departure('2', 'N1', 'Jaworzniaków', fiveMinutesAheadIso, undefined, 0),
    ];

    mockApiRepository.fetchDepartures.mockResolvedValue(rawDepartures);

    const filteredDepartures = await getLiveDeparturesUseCase.execute(2072);
    expect(filteredDepartures).toHaveLength(1);
    expect(filteredDepartures[0].routeNumber.value).toBe('N1');
  });
});
