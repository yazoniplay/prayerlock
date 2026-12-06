import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
} from "adhan";

export type PrayerCalculationMethod =
  | "mwl"
  | "egyptian"
  | "ummAlQura"
  | "karachi"
  | "northAmerica"
  | "turkey";

export type AsrMadhab = "shafi" | "hanafi";

export type HighLatitudeAdjustment =
  | "middleOfTheNight"
  | "seventhOfTheNight"
  | "twilightAngle";

export function createPrayerTimes(
  latitude: number,
  longitude: number,
  date: Date,
  method: PrayerCalculationMethod,
  madhab: AsrMadhab,
  highLatitudeAdjustment: HighLatitudeAdjustment = "middleOfTheNight",
) {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new RangeError("Coordinates are outside valid geographic bounds.");
  }

  const methods = {
    mwl: CalculationMethod.MuslimWorldLeague,
    egyptian: CalculationMethod.Egyptian,
    ummAlQura: CalculationMethod.UmmAlQura,
    karachi: CalculationMethod.Karachi,
    northAmerica: CalculationMethod.NorthAmerica,
    turkey: CalculationMethod.Turkey,
  };

  const parameters = methods[method]();
  parameters.madhab = madhab === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  parameters.highLatitudeRule = {
    middleOfTheNight: HighLatitudeRule.MiddleOfTheNight,
    seventhOfTheNight: HighLatitudeRule.SeventhOfTheNight,
    twilightAngle: HighLatitudeRule.TwilightAngle,
  }[highLatitudeAdjustment];

  return new PrayerTimes(
    new Coordinates(latitude, longitude),
    date,
    parameters,
  );
}
