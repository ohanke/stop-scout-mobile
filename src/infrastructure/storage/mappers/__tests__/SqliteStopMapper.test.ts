import { Stop } from '../../../../domain/entities/Stop';
import { Coordinates } from '../../../../domain/value-objects/Coordinates';
import { SqliteStopRowDto } from '../../dto/SqliteStopRowDto';
import { SqliteStopMapper } from '../SqliteStopMapper';

describe('Mapper: SqliteStopMapper', () => {
  it('maps a SQLite row DTO into a rich Stop domain entity', () => {
    const rowDto: SqliteStopRowDto = {
      stopId: 2072,
      stopName: 'Dworzec Główny',
      stopDesc: 'Gdańsk Główny',
      stopLat: 54.352,
      stopLon: 18.646,
      notes: 'Peron tramwajowy',
    };

    const stopEntity = SqliteStopMapper.toEntity(rowDto);

    expect(stopEntity.stopId).toBe(2072);
    expect(stopEntity.stopName).toBe('Dworzec Główny');
    expect(stopEntity.coordinates.latitude).toBe(54.352);
    expect(stopEntity.coordinates.longitude).toBe(18.646);
    expect(stopEntity.stopDesc).toBe('Gdańsk Główny');
    expect(stopEntity.notes).toBe('Peron tramwajowy');
  });

  it('maps a Stop entity back into a flat SQLite row DTO', () => {
    const stopEntity = new Stop(
      2072,
      'Dworzec Główny',
      new Coordinates(54.352, 18.646)
    );

    const rowDto = SqliteStopMapper.toRow(stopEntity);

    expect(rowDto).toEqual({
      stopId: 2072,
      stopName: 'Dworzec Główny',
      stopDesc: null,
      stopLat: 54.352,
      stopLon: 18.646,
      notes: null,
    });
  });
});
