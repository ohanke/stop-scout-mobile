import { Coordinates } from '../Coordinates';

describe('Value Object: Coordinates', () => {
  it('tworzy poprawną instancję dla prawidłowych danych geograficznych', () => {
    const coordinates = new Coordinates(54.352, 18.646, 5.0);

    expect(coordinates.latitude).toBe(54.352);
    expect(coordinates.longitude).toBe(18.646);
    expect(coordinates.accuracy).toBe(5.0);
  });

  it('rzuca wyjątek przy próbie utworzenia współrzędnych spoza zakresu', () => {
    expect(() => new Coordinates(95, 18.0)).toThrow('Nieprawidłowa szerokość');
    expect(() => new Coordinates(-91, 18.0)).toThrow('Nieprawidłowa szerokość');
    expect(() => new Coordinates(54.0, 185)).toThrow('Nieprawidłowa długość');
    expect(() => new Coordinates(54.0, -181)).toThrow('Nieprawidłowa długość');
    expect(() => new Coordinates(NaN, 18.0)).toThrow();
    expect(() => new Coordinates(54.0, Infinity)).toThrow();
  });

  it('porównuje współrzędne metodą equals()', () => {
    const firstPoint = new Coordinates(54.352, 18.646);
    const secondPoint = new Coordinates(54.352, 18.646);
    const thirdPoint = new Coordinates(54.37, 18.61);

    expect(firstPoint.equals(secondPoint)).toBe(true);
    expect(firstPoint.equals(thirdPoint)).toBe(false);
    expect(firstPoint.equals(null)).toBe(false);
    expect(firstPoint.equals(undefined)).toBe(false);
  });

  it('oblicza odległość za pomocą wzoru Haversine (distanceToInMeters)', () => {
    const gdanskGlownyCoordinates = new Coordinates(54.352, 18.646);
    const sopotStationCoordinates = new Coordinates(54.4418, 18.56);

    expect(gdanskGlownyCoordinates.distanceToInMeters(gdanskGlownyCoordinates)).toBe(0);

    const distanceInMeters =
      gdanskGlownyCoordinates.distanceToInMeters(sopotStationCoordinates);
    expect(distanceInMeters).toBeGreaterThan(11000);
    expect(distanceInMeters).toBeLessThan(12000);
  });
});
