import { DepartureDelay } from '../value-objects/DepartureDelay';
import { RouteNumber } from '../value-objects/RouteNumber';

export function formatDepartureClockTime(rawTime: string | undefined): string {
  if (!rawTime) {
    return '--:--';
  }

  const trimmedTime = rawTime.trim();
  if (!trimmedTime) {
    return '--:--';
  }

  if (trimmedTime.includes('T') || trimmedTime.includes('-')) {
    const parsedDate = new Date(trimmedTime);
    if (!Number.isNaN(parsedDate.getTime())) {
      const hours = String(parsedDate.getHours()).padStart(2, '0');
      const minutes = String(parsedDate.getMinutes()).padStart(2, '0');
      return `${hours}:${minutes}`;
    }
  }

  return trimmedTime;
}

export class Departure {
  public readonly routeNumber: RouteNumber;
  public readonly delay: DepartureDelay;

  constructor(
    public readonly id: string,
    rawRouteIdentifier: number | string,
    public readonly headsign: string,
    public readonly theoreticalTime: string,
    public readonly estimatedTime?: string,
    rawDelayInSeconds?: number | null
  ) {
    this.routeNumber = new RouteNumber(rawRouteIdentifier);
    this.delay = new DepartureDelay(rawDelayInSeconds);
  }

  public getDisplayTheoreticalTime(): string {
    return formatDepartureClockTime(this.theoreticalTime);
  }

  public getDisplayEstimatedTime(): string | undefined {
    if (!this.estimatedTime) {
      return undefined;
    }
    return formatDepartureClockTime(this.estimatedTime);
  }
}
