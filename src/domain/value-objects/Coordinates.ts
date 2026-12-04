export class Coordinates {
  constructor(
    public readonly latitude: number,
    public readonly longitude: number,
    public readonly accuracy: number | null = null
  ) {
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      throw new Error(`Nieprawidłowa szerokość geograficzna (latitude): ${latitude}`);
    }
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      throw new Error(`Nieprawidłowa długość geograficzna (longitude): ${longitude}`);
    }
  }

  public equals(otherCoordinates: Coordinates | null | undefined): boolean {
    if (!otherCoordinates) {
      return false;
    }
    return (
      this.latitude === otherCoordinates.latitude &&
      this.longitude === otherCoordinates.longitude
    );
  }

  /**
   * Oblicza odległość w linii prostej (w metrach) do innego punktu za pomocą wzoru Haversine'a.
   */
  public distanceToInMeters(targetCoordinates: Coordinates): number {
    const earthRadiusInMeters = 6371e3;
    const degreesToRadians = (degrees: number): number => (degrees * Math.PI) / 180;

    const deltaLatitudeInRadians = degreesToRadians(
      targetCoordinates.latitude - this.latitude
    );
    const deltaLongitudeInRadians = degreesToRadians(
      targetCoordinates.longitude - this.longitude
    );

    const haversineComponent =
      Math.sin(deltaLatitudeInRadians / 2) * Math.sin(deltaLatitudeInRadians / 2) +
      Math.cos(degreesToRadians(this.latitude)) *
        Math.cos(degreesToRadians(targetCoordinates.latitude)) *
        Math.sin(deltaLongitudeInRadians / 2) *
        Math.sin(deltaLongitudeInRadians / 2);

    const centralAngle =
      2 * Math.atan2(Math.sqrt(haversineComponent), Math.sqrt(1 - haversineComponent));

    return Math.round(earthRadiusInMeters * centralAngle);
  }
}
