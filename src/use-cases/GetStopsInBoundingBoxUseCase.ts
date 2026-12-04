import { Stop } from '../domain/entities/Stop';
import { IStopRepository } from '../domain/repositories/IStopRepository';
import { GeoBoundingBox } from '../domain/value-objects/GeoBoundingBox';

export class GetStopsInBoundingBoxUseCase {
  constructor(private readonly stopRepository: IStopRepository) {}

  public async execute(boundingBox: GeoBoundingBox): Promise<Stop[]> {
    if (!boundingBox.shouldRenderMarkers()) {
      return [];
    }

    return this.stopRepository.getStopsInBoundingBox(boundingBox);
  }
}
