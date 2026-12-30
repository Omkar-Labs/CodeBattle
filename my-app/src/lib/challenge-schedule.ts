export const TOTAL_CHALLENGE_DAYS = 45;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export type ChallengeWindow = {
  activeDay: number;
  hasStarted: boolean;
  isTestMode: boolean;
  isChallengeOver: boolean;
  startDateIso: string;
  secondsUntilNextRollover: number;
};

/**
 * Computes the single unlocked day (1..45) for the 45-Day DSA Challenge.
 *
 * Rules:
 * - Challenge starts on CHALLENGE_START_DATE (default 2027-01-05) at 00:00 IST.
 * - Before the start date, Test Mode strictly locks users to Day 1 so flows
 *   can be tested without leaking future days.
 * - Users can NEVER access days before or after the active day.
 */
export function getChallengeWindow(now: Date = new Date()): ChallengeWindow {
  const startStr = process.env.CHALLENGE_START_DATE?.trim() || "2027-01-05";
  const [year, month, day] = startStr.split("-").map(Number);

  // Midnight IST (UTC+05:30) of CHALLENGE_START_DATE expressed in UTC epoch ms
  const startMidnightUtcMs =
    Date.UTC(year || 2027, (month || 1) - 1, day || 5, 0, 0, 0) -
    IST_OFFSET_MS;

  const nowMs = now.getTime();

  // Compute seconds until next IST midnight
  const nowIstMs = nowMs + IST_OFFSET_MS;
  const msIntoIstDay = ((nowIstMs % DAY_MS) + DAY_MS) % DAY_MS;
  const secondsUntilNextRollover = Math.max(
    1,
    Math.ceil((DAY_MS - msIntoIstDay) / 1000)
  );

  if (nowMs < startMidnightUtcMs) {
    return {
      activeDay: 1,
      hasStarted: false,
      isTestMode: true,
      isChallengeOver: false,
      startDateIso: startStr,
      secondsUntilNextRollover,
    };
  }

  const daysSinceStart = Math.floor((nowMs - startMidnightUtcMs) / DAY_MS) + 1;

  if (daysSinceStart > TOTAL_CHALLENGE_DAYS) {
    return {
      activeDay: TOTAL_CHALLENGE_DAYS,
      hasStarted: true,
      isTestMode: false,
      isChallengeOver: true,
      startDateIso: startStr,
      secondsUntilNextRollover: 0,
    };
  }

  return {
    activeDay: Math.max(1, daysSinceStart),
    hasStarted: true,
    isTestMode: false,
    isChallengeOver: false,
    startDateIso: startStr,
    secondsUntilNextRollover,
  };
}

export type DayAccessCheck =
  | { allowed: true; activeDay: number }
  | {
      allowed: false;
      activeDay: number;
      reason: "past" | "future" | "invalid";
    };

export function checkDayAccess(
  requestedDay: number,
  windowInfo: ChallengeWindow = getChallengeWindow()
): DayAccessCheck {
  if (
    !Number.isInteger(requestedDay) ||
    requestedDay < 1 ||
    requestedDay > TOTAL_CHALLENGE_DAYS
  ) {
    return { allowed: false, activeDay: windowInfo.activeDay, reason: "invalid" };
  }

  if (requestedDay < windowInfo.activeDay) {
    return { allowed: false, activeDay: windowInfo.activeDay, reason: "past" };
  }

  if (requestedDay > windowInfo.activeDay) {
    return { allowed: false, activeDay: windowInfo.activeDay, reason: "future" };
  }

  return { allowed: true, activeDay: windowInfo.activeDay };
}
