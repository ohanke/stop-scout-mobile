import { Coordinates } from '../../value-objects/Coordinates';
import { Departure, formatDepartureClockTime } from '../Departure';
import { Stop } from '../Stop';

describe('Domain Entities: Stop and Departure', () => {
  describe('Stop', () => {
    it('creates a valid Stop entity and preserves coordinates and optional fields', () => {
      const coordinates = new Coordinates(54.352, 18.646);
      const stop = new Stop(2072, 'Dworzec Główny', coordinates, 'Peron 1', 'Węzeł');

      expect(stop.stopId).toBe(2072);
      expect(stop.stopName).toBe('Dworzec Główny');
      expect(stop.coordinates.equals(coordinates)).toBe(true);
      expect(stop.stopDesc).toBe('Peron 1');
      expect(stop.notes).toBe('Węzeł');
    });

    it('rejects non-positive stop identifiers or empty stop names', () => {
      const coordinates = new Coordinates(54.352, 18.646);

      expect(() => new Stop(0, 'Dworzec Główny', coordinates)).toThrow(
        'Nieprawidłowy identyfikator przystanku'
      );
      expect(() => new Stop(-5, 'Dworzec Główny', coordinates)).toThrow(
        'Nieprawidłowy identyfikator przystanku'
      );
      expect(() => new Stop(2072, '   ', coordinates)).toThrow(
        'Nazwa przystanku nie może być pusta.'
      );
    });

    it('computes distance to target coordinates and returns a new immutable copy with updated notes', () => {
      const gdanskCoordinates = new Coordinates(54.352, 18.646);
      const sopotCoordinates = new Coordinates(54.4418, 18.56);
      const originalStop = new Stop(2072, 'Dworzec Główny', gdanskCoordinates);

      const updatedStop = originalStop.withNotes('Przystanek przesiadkowy');

      expect(originalStop.notes).toBeUndefined();
      expect(updatedStop.notes).toBe('Przystanek przesiadkowy');
      expect(updatedStop.stopId).toBe(2072);
      expect(updatedStop.distanceToInMeters(sopotCoordinates)).toBeGreaterThan(11000);
    });
  });

  describe('Departure and clock time formatting', () => {
    it('creates Departure with normalized RouteNumber and DepartureDelay value objects', () => {
      const departure = new Departure(
        'trip-1',
        10177,
        'Brętowo PKM',
        '19:36',
        '19:39',
        180
      );

      expect(departure.routeNumber.value).toBe('177');
      expect(departure.delay.severity).toBe('MAJOR');
      expect(departure.delay.formattedText).toBe('+3 min');
      expect(departure.getDisplayTheoreticalTime()).toBe('19:36');
      expect(departure.getDisplayEstimatedTime()).toBe('19:39');
    });

    it('formats ISO-8601 UTC timestamps into local HH:mm while preserving plain HH:mm strings', () => {
      const isoString = '2026-10-15T12:15:00Z';
      const parsedDate = new Date(isoString);
      const expectedLocalTime = `${String(parsedDate.getHours()).padStart(2, '0')}:${String(
        parsedDate.getMinutes()
      ).padStart(2, '0')}`;

      expect(formatDepartureClockTime(isoString)).toBe(expectedLocalTime);
      expect(formatDepartureClockTime('19:09')).toBe('19:09');
      expect(formatDepartureClockTime(undefined)).toBe('--:--');
      expect(formatDepartureClockTime('   ')).toBe('--:--');
    });
  });
});
