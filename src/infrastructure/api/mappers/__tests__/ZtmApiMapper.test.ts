import { ZtmDepartureDto } from '../../dto/ZtmDepartureDto';
import { ZtmStopDto } from '../../dto/ZtmStopDto';
import { ZtmApiMapper } from '../ZtmApiMapper';

describe('Mapper: ZtmApiMapper', () => {
  it('generuje unikalne identyfikatory encji Departure nawet przy zduplikowanym dto.id z API ZTM', () => {
    const duplicateApiPayload: ZtmDepartureDto[] = [
      {
        id: 'TRIP_9981',
        routeId: 10177,
        headsign: 'Brętowo PKM',
        theoreticalTime: '2026-10-15T12:10:00Z',
        delayInSeconds: 60,
      },
      {
        id: 'TRIP_9981',
        routeId: 10177,
        headsign: 'Brętowo PKM',
        theoreticalTime: '2026-10-15T12:10:00Z',
        delayInSeconds: 60,
      },
    ];

    const departureEntities = duplicateApiPayload.map((departureDto, index) =>
      ZtmApiMapper.toDepartureEntity(departureDto, index)
    );

    expect(departureEntities).toHaveLength(2);
    expect(departureEntities[0].id).not.toBe(departureEntities[1].id);
    expect(departureEntities[0].routeNumber.value).toBe('177');
  });

  it('tworzy bezpieczny identyfikator oraz nazwę zastępczą przy brakujących polach DTO', () => {
    const rawDepartureDto: ZtmDepartureDto = {
      routeId: 6,
      headsign: 'Łostowice Świętokrzyska',
      theoreticalTime: '12:30',
    };

    const rawStopDto: ZtmStopDto = {
      stopId: 2072,
      stopName: null,
      stopDesc: null,
      stopLat: 54.352,
      stopLon: 18.646,
    };

    const departure = ZtmApiMapper.toDepartureEntity(rawDepartureDto, 0);
    const stop = ZtmApiMapper.toStopEntity(rawStopDto);

    expect(departure.id).toBe('6-12:30-0');
    expect(stop.stopName).toBe('Przystanek #2072');
  });
});
