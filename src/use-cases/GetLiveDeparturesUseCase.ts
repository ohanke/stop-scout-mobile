import { Departure } from '../domain/entities/Departure';
import { IZtmApiRepository } from '../domain/repositories/IZtmApiRepository';

export class GetLiveDeparturesUseCase {
  constructor(private readonly ztmApiRepository: IZtmApiRepository) {}

  public async execute(stopId: number): Promise<Departure[]> {
    const departures = await this.ztmApiRepository.fetchDepartures(stopId);
    const currentTimestamp = Date.now();

    return departures.filter((departure) => {
      const departureTimeText = departure.estimatedTime || departure.theoreticalTime;
      if (!departureTimeText) {
        return true;
      }

      let departureTimestamp: number;
      if (departureTimeText.includes('T') || departureTimeText.includes('-')) {
        departureTimestamp = new Date(departureTimeText).getTime();
      } else {
        const [hours, minutes] = departureTimeText.split(':').map(Number);
        if (Number.isNaN(hours) || Number.isNaN(minutes)) {
          return true;
        }
        const departureDate = new Date();
        departureDate.setHours(hours, minutes, 0, 0);
        departureTimestamp = departureDate.getTime();
      }

      if (Number.isNaN(departureTimestamp)) {
        return true;
      }

      const differenceInMinutes = (departureTimestamp - currentTimestamp) / (1000 * 60);
      return differenceInMinutes >= -2;
    });
  }
}
