import AsyncStorage from "@react-native-async-storage/async-storage";

export const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type PrayerName = (typeof PRAYER_NAMES)[number];

export type PrayerLog = {
  date: string;
  completed: PrayerName[];
};

const STORAGE_KEY = "@prayerlock/prayer-log/v1";

export function localDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isPrayerName(value: unknown): value is PrayerName {
  return typeof value === "string" && (PRAYER_NAMES as readonly string[]).includes(value);
}

async function readAll(): Promise<Record<string, PrayerName[]>> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const result: Record<string, PrayerName[]> = {};
    for (const [date, value] of Object.entries(parsed)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Array.isArray(value)) continue;
      result[date] = [...new Set(value.filter(isPrayerName))];
    }
    return result;
  } catch {
    return {};
  }
}

export async function getPrayerLog(date: Date = new Date()): Promise<PrayerLog> {
  const key = localDateKey(date);
  const all = await readAll();
  return { date: key, completed: all[key] ?? [] };
}

export async function setPrayerCompleted(
  prayer: PrayerName,
  completed: boolean,
  date: Date = new Date(),
): Promise<PrayerLog> {
  const key = localDateKey(date);
  const all = await readAll();
  const current = new Set(all[key] ?? []);
  if (completed) current.add(prayer);
  else current.delete(prayer);
  const next = [...current].filter(isPrayerName);
  if (next.length) all[key] = next;
  else delete all[key];
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  return { date: key, completed: next };
}

export async function getPrayerHistory(): Promise<PrayerLog[]> {
  const all = await readAll();
  return Object.entries(all)
    .map(([date, completed]) => ({ date, completed }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getCompletionStreak(history: PrayerLog[], today: Date = new Date()): number {
  const completedDays = new Set(
    history.filter((entry) => PRAYER_NAMES.every((name) => entry.completed.includes(name))).map((entry) => entry.date),
  );
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!completedDays.has(localDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (completedDays.has(localDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function getMonthCompletion(history: PrayerLog[], today: Date = new Date()): number {
  const year = today.getFullYear();
  const month = today.getMonth();
  const elapsedDays = today.getDate();
  const completed = history
    .filter((entry) => {
      const date = new Date(`${entry.date}T12:00:00`);
      return date.getFullYear() === year && date.getMonth() === month;
    })
    .reduce((total, entry) => total + entry.completed.length, 0);
  return Math.round((completed / (elapsedDays * PRAYER_NAMES.length)) * 100);
}
