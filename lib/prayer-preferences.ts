import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  AsrMadhab,
  HighLatitudeAdjustment,
  PrayerCalculationMethod,
} from "./prayer-times";

const STORAGE_KEY = "@prayerlock/prayer-preferences/v1";

export type PrayerPreferences = {
  latitude: number;
  longitude: number;
  area: string;
  method: PrayerCalculationMethod;
  madhab: AsrMadhab;
  highLatitude: HighLatitudeAdjustment;
};

export const DEFAULT_PRAYER_PREFERENCES = {
  method: "mwl",
  madhab: "shafi",
  highLatitude: "middleOfTheNight",
} as const;

export async function loadPrayerPreferences(): Promise<PrayerPreferences | null> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    const value = JSON.parse(raw) as Partial<PrayerPreferences>;
    if (
      typeof value.latitude !== "number" ||
      !Number.isFinite(value.latitude) ||
      value.latitude < -90 ||
      value.latitude > 90 ||
      typeof value.longitude !== "number" ||
      !Number.isFinite(value.longitude) ||
      value.longitude < -180 ||
      value.longitude > 180 ||
      typeof value.area !== "string" ||
      !["mwl", "egyptian", "ummAlQura", "karachi", "northAmerica", "turkey"].includes(String(value.method)) ||
      !["shafi", "hanafi"].includes(String(value.madhab)) ||
      !["middleOfTheNight", "seventhOfTheNight", "twilightAngle"].includes(String(value.highLatitude))
    ) {
      return null;
    }
    return value as PrayerPreferences;
  } catch {
    return null;
  }
}

export async function savePrayerPreferences(value: PrayerPreferences): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(value));
}

export async function clearPrayerPreferences(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
