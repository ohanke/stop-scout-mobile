import { Coordinates } from '../Coordinates';
import { GeoBoundingBox } from '../GeoBoundingBox';

describe('Value Object: GeoBoundingBox', () => {
  it('rzuca wyjątek, jeśli minLat > maxLat lub minLon > maxLon', () => {
    expect(() => new GeoBoundingBox(55.0, 54.0, 18.0, 19.0, 15)).toThrow(
      'Wartość minLat nie może być większa niż maxLat.'
    );
    expect(() => new GeoBoundingBox(54.0, 55.0, 19.0, 18.0, 15)).toThrow(
      'Wartość minLon nie może być większa niż maxLon.'
    );
  });

  it('włącza renderowanie markerów tylko od wymaganego poziomu przybliżenia (zoom >= 15)', () => {
    const boundingBoxLowZoom = new GeoBoundingBox(54.3, 54.4, 18.6, 18.7, 14);
    const boundingBoxMinZoom = new GeoBoundingBox(54.3, 54.4, 18.6, 18.7, 15);
    const boundingBoxHighZoom = new GeoBoundingBox(54.3, 54.4, 18.6, 18.7, 18);

    expect(boundingBoxLowZoom.shouldRenderMarkers()).toBe(false);
    expect(boundingBoxMinZoom.shouldRenderMarkers()).toBe(true);
    expect(boundingBoxHighZoom.shouldRenderMarkers()).toBe(true);
  });

  it('sprawdza, czy punkt Coordinates mieści się wewnątrz wycinka mapy', () => {
    const boundingBox = new GeoBoundingBox(54.3, 54.4, 18.5, 18.7, 16);

    const insidePoint = new Coordinates(54.35, 18.6);
    const borderPoint = new Coordinates(54.3, 18.5);
    const outsideLatitudePoint = new Coordinates(54.45, 18.6);
    const outsideLongitudePoint = new Coordinates(54.35, 18.8);

    expect(boundingBox.contains(insidePoint)).toBe(true);
    expect(boundingBox.contains(borderPoint)).toBe(true);
    expect(boundingBox.contains(outsideLatitudePoint)).toBe(false);
    expect(boundingBox.contains(outsideLongitudePoint)).toBe(false);
  });
});
