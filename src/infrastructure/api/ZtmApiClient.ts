import { Departure } from '../../domain/entities/Departure';
import { Stop } from '../../domain/entities/Stop';
import { IZtmApiRepository } from '../../domain/repositories/IZtmApiRepository';
import { ZtmDepartureDto } from './dto/ZtmDepartureDto';
import { ZtmStopDto } from './dto/ZtmStopDto';
import { ZtmApiMapper } from './mappers/ZtmApiMapper';

export class ZtmApiClient implements IZtmApiRepository {
  private readonly stopsUrl =
    'https://ckan.multimediagdansk.pl/dataset/c24aa637-3619-4dc2-a171-a23eec8f2172/resource/4c4025f0-01bf-41f7-a39f-d156d201b82b/download/stops.json';

  public async fetchStopsFromApi(): Promise<Stop[]> {
    const response = await fetch(this.stopsUrl);
    if (!response.ok) {
      throw new Error(`Błąd pobierania przystanków ZTM: ${response.status}`);
    }

    const json = await response.json();
    const dateKey = Object.keys(json)[0];
    const rawStops: ZtmStopDto[] = Array.isArray(json?.stops)
      ? json.stops
      : (json[dateKey]?.stops ?? []);

    return rawStops
      .filter((stopDto) => {
        const hasCoordinateValues =
          stopDto.stopLat !== null &&
          stopDto.stopLat !== undefined &&
          stopDto.stopLat !== '' &&
          stopDto.stopLon !== null &&
          stopDto.stopLon !== undefined &&
          stopDto.stopLon !== '';

        if (!hasCoordinateValues) {
          return false;
        }

        const parsedStopId = Number(stopDto.stopId);
        const parsedLatitude = Number(stopDto.stopLat);
        const parsedLongitude = Number(stopDto.stopLon);

        return (
          Number.isFinite(parsedStopId) &&
          parsedStopId > 0 &&
          Number.isFinite(parsedLatitude) &&
          parsedLatitude >= -90 &&
          parsedLatitude <= 90 &&
          Number.isFinite(parsedLongitude) &&
          parsedLongitude >= -180 &&
          parsedLongitude <= 180
        );
      })
      .map(ZtmApiMapper.toStopEntity);
  }

  public async fetchDepartures(stopId: number): Promise<Departure[]> {
    const response = await fetch(
      `https://ckan2.multimediagdansk.pl/departures?stopId=${stopId}`
    );
    if (!response.ok) {
      throw new Error(`Błąd pobierania odjazdów dla słupka ${stopId}`);
    }

    const json = await response.json();
    const rawDepartures: ZtmDepartureDto[] = json.departures || [];

    return rawDepartures.map(ZtmApiMapper.toDepartureEntity);
  }
}
