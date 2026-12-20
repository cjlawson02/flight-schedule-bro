/**
 * Approximate sunset time using the standard sunrise equation (NOAA-style
 * simplification). Accurate to roughly ±2 minutes at mid latitudes, which is
 * plenty for keeping solo bookings in daylight.
 *
 * @see https://en.wikipedia.org/wiki/Sunrise_equation
 */

const DEG = Math.PI / 180;
const J2000 = 2451545;
const UNIX_EPOCH_JD = 2440587.5;
const MS_PER_DAY = 86_400_000;
/** Apparent sunset: upper limb on horizon incl. refraction. */
const SUNSET_ALTITUDE_DEG = -0.833;
const EARTH_OBLIQUITY_DEG = 23.4397;

export interface GeoCoordinates {
  latitude: number;
  /** Degrees east (west is negative). */
  longitude: number;
}

/**
 * Sunset instant for a local calendar day at the given coordinates.
 * @param isoDate - Local calendar date `YYYY-MM-DD`
 * @returns Sunset as a Date, or `null` during polar day/night.
 */
export function getSunset(isoDate: string, coords: GeoCoordinates): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    throw new Error(`getSunset expects YYYY-MM-DD, got "${isoDate}"`);
  }
  const [, y, m, d] = match;
  const midnightUtcMs = Date.UTC(Number(y), Number(m) - 1, Number(d));

  const julianDay = midnightUtcMs / MS_PER_DAY + UNIX_EPOCH_JD;
  const n = Math.ceil(julianDay - J2000 + 0.0008);
  const meanSolarTime = n - coords.longitude / 360;

  const meanAnomaly = (357.5291 + 0.98560028 * meanSolarTime) % 360;
  const mRad = meanAnomaly * DEG;
  const center = 1.9148 * Math.sin(mRad) + 0.02 * Math.sin(2 * mRad) + 0.0003 * Math.sin(3 * mRad);
  const eclipticLongitude = (meanAnomaly + center + 180 + 102.9372) % 360;
  const lambdaRad = eclipticLongitude * DEG;

  const solarTransit =
    J2000 + meanSolarTime + 0.0053 * Math.sin(mRad) - 0.0069 * Math.sin(2 * lambdaRad);

  const sinDeclination = Math.sin(lambdaRad) * Math.sin(EARTH_OBLIQUITY_DEG * DEG);
  const cosDeclination = Math.cos(Math.asin(sinDeclination));
  const latRad = coords.latitude * DEG;

  const cosHourAngle =
    (Math.sin(SUNSET_ALTITUDE_DEG * DEG) - Math.sin(latRad) * sinDeclination) /
    (Math.cos(latRad) * cosDeclination);
  if (cosHourAngle < -1 || cosHourAngle > 1) {
    return null;
  }

  const hourAngleDeg = Math.acos(cosHourAngle) / DEG;
  const sunsetJulian = solarTransit + hourAngleDeg / 360;
  return new Date(Math.round((sunsetJulian - UNIX_EPOCH_JD) * MS_PER_DAY));
}
