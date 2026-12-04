import { Stop } from '../domain/entities/Stop';
import { IStopRepository } from '../domain/repositories/IStopRepository';
import { IZtmApiRepository } from '../domain/repositories/IZtmApiRepository';

export class SyncStopsUseCase {
  constructor(
    private readonly stopRepository: IStopRepository,
    private readonly ztmApiRepository: IZtmApiRepository
  ) {}

  public async execute(forceRefresh = false): Promise<Stop[]> {
    await this.stopRepository.initDatabase();

    if (!forceRefresh) {
      const cachedStops = await this.stopRepository.getAllStops();
      if (cachedStops.length > 0) {
        return cachedStops;
      }
    }

    const remoteStops = await this.ztmApiRepository.fetchStopsFromApi();
    await this.stopRepository.saveStops(remoteStops);
    return remoteStops;
  }
}
