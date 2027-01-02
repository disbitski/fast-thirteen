import test from "node:test";
import assert from "node:assert/strict";
import {
  correctSession,
  createSessionId,
  currentStreak,
  deleteSession,
  durationMs,
  endFast,
  formatDuration,
  formatHoursAndMinutes,
  isComplete,
  normalizeTargetHours,
  progress,
  startFast,
  summarize,
} from "../src/fasting.js";

function session(startedAt, endedAt, targetHours = 13) {
  return { id: startedAt, startedAt, endedAt, targetHours };
}

test("calculates duration and progress toward a 13-hour fast", () => {
  const active = session("2026-06-12T08:00:00.000Z", null);
  const now = new Date("2026-06-12T14:30:00.000Z");

  assert.equal(durationMs(active, now), 6.5 * 60 * 60 * 1000);
  assert.equal(progress(active, now), 0.5);
  assert.equal(isComplete(active, now), false);
});

test("a backward clock adjustment clamps progress and the timer recovers afterward", () => {
  const active = startFast(new Date("2026-10-15T18:00:00.000Z"), 13);
  const adjustedNow = new Date("2026-10-15T17:59:00.000Z");

  assert.equal(durationMs(active, adjustedNow), 0);
  assert.equal(progress(active, adjustedNow), 0);
  assert.equal(isComplete(active, adjustedNow), false);
  assert.equal(formatDuration(durationMs(active, adjustedNow)), "00:00:00");

  const recoveredNow = new Date("2026-10-15T18:30:00.000Z");
  assert.equal(durationMs(active, recoveredNow), 30 * 60 * 1000);
  assert.equal(progress(active, recoveredNow), 0.5 / 13);
  assert.equal(formatDuration(durationMs(active, recoveredNow)), "00:30:00");
});

test("a spring clock change does not count the skipped hour toward a fast", () => {
  const active = startFast(new Date("2026-03-07T19:00:00-05:00"), 13);
  const morning = new Date("2026-03-08T08:00:00-04:00");

  assert.equal(durationMs(active, morning), 12 * 60 * 60 * 1000);
  assert.equal(progress(active, morning), 12 / 13);
  assert.equal(isComplete(active, morning), false);
  assert.equal(isComplete(active, new Date("2026-03-08T09:00:00-04:00")), true);
});

test("the repeated autumn hour counts toward elapsed fasting time", () => {
  const active = startFast(new Date("2026-11-01T01:30:00-04:00"), 1);
  const repeatedTime = new Date("2026-11-01T01:30:00-05:00");

  assert.equal(durationMs(active, repeatedTime), 60 * 60 * 1000);
  assert.equal(progress(active, repeatedTime), 1);
  assert.equal(isComplete(active, repeatedTime), true);
});

test("a half-hour goal completes at the exact target time", () => {
  const active = startFast(new Date("2026-09-08T18:00:00.000Z"), 14.5);
  const justBefore = new Date("2026-09-09T08:29:59.999Z");
  const atTarget = new Date("2026-09-09T08:30:00.000Z");

  assert.equal(isComplete(active, justBefore), false);
  assert.ok(progress(active, justBefore) < 1);
  assert.equal(isComplete(active, atTarget), true);
  assert.equal(progress(active, atTarget), 1);
});

test("caps progress when a fast exceeds its target", () => {
  const complete = session("2026-06-11T18:00:00.000Z", "2026-06-12T08:00:00.000Z");

  assert.equal(progress(complete), 1);
  assert.equal(isComplete(complete), true);
});

test("an active fast keeps counting beyond a 48-hour goal", () => {
  const active = startFast(new Date("2026-10-16T18:00:00.000Z"), 48);
  const now = new Date("2026-10-18T18:30:00.000Z");

  assert.equal(active.endedAt, null);
  assert.equal(durationMs(active, now), 48.5 * 60 * 60 * 1000);
  assert.equal(formatDuration(durationMs(active, now)), "48:30:00");
  assert.equal(formatHoursAndMinutes(durationMs(active, now)), "48:30");
  assert.equal(progress(active, now), 1);
  assert.equal(isComplete(active, now), true);
});

test("an ended fast keeps its duration and progress when the clock moves in either direction", () => {
  const active = startFast(new Date("2026-09-06T20:00:00.000Z"), 13);
  const ended = endFast(active, new Date("2026-09-07T08:00:00.000Z"));
  const earlierClock = new Date("2026-09-07T07:00:00.000Z");
  const nextDay = new Date("2026-09-08T08:00:00.000Z");

  for (const now of [earlierClock, nextDay]) {
    assert.equal(durationMs(ended, now), 12 * 60 * 60 * 1000);
    assert.equal(progress(ended, now), 12 / 13);
    assert.equal(isComplete(ended, now), false);
  }
});

test("ending a fast twice preserves the original end time", () => {
  const active = startFast(new Date("2026-09-12T18:00:00.000Z"), 13);
  const ended = endFast(active, new Date("2026-09-13T07:00:00.000Z"));
  const original = { ...ended };

  assert.throws(
    () => endFast(ended, new Date("2026-09-13T08:00:00.000Z")),
    /Fast has already ended/,
  );
  assert.deepEqual(ended, original);
});

test("ending a fast preserves its exact end time, identity, and captured goal without mutating it", () => {
  const active = startFast(new Date("2026-10-26T18:00:00.000Z"), 14.5);
  const original = { ...active };
  const endedAt = new Date("2026-10-27T09:00:12.345Z");
  const ended = endFast(active, endedAt);

  assert.equal(ended.id, active.id);
  assert.equal(ended.startedAt, active.startedAt);
  assert.equal(ended.targetHours, 14.5);
  assert.equal(ended.endedAt, endedAt.toISOString());
  assert.equal(ended.updatedAt, endedAt.toISOString());
  assert.equal(isComplete(ended), true);
  assert.deepEqual(active, original);
});

test("ending before the start leaves the running fast unchanged", () => {
  const active = startFast(new Date("2026-06-12T08:00:00.000Z"));
  const original = { ...active };

  assert.throws(
    () => endFast(active, new Date("2026-06-12T07:59:59.999Z")),
    /cannot end before it starts/,
  );
  assert.deepEqual(active, original);
});

test("summarizes completed fasts and total tracked time", () => {
  const sessions = [
    session("2026-06-10T18:00:00.000Z", "2026-06-11T07:00:00.000Z"),
    session("2026-06-11T18:00:00.000Z", "2026-06-12T06:00:00.000Z"),
  ];

  const stats = summarize(sessions, new Date("2026-06-12T12:00:00.000Z"));

  assert.equal(stats.completedFasts, 1);
  assert.equal(stats.totalHours, 25);
});

test("counts a streak ending today or yesterday regardless of session order", () => {
  const sessions = [
    session("2026-06-09T10:00:00", "2026-06-10T00:00:00"),
    session("2026-06-10T10:00:00", "2026-06-11T00:00:00"),
    session("2026-06-11T10:00:00", "2026-06-12T00:00:00"),
  ];

  assert.equal(currentStreak(sessions, new Date("2026-06-12T12:00:00")), 3);
  assert.equal(currentStreak(sessions, new Date("2026-06-13T12:00:00")), 3);
  assert.equal(currentStreak(sessions, new Date("2026-06-14T12:00:00")), 0);
  assert.equal(currentStreak([...sessions].reverse(), new Date("2026-06-12T12:00:00")), 3);
});

test("a goal-reaching running fast extends the streak only after it ends", () => {
  const yesterday = session("2026-11-16T18:00:00", "2026-11-17T07:00:00");
  const active = startFast(new Date("2026-11-17T18:00:00"), 13);
  const now = new Date("2026-11-18T08:00:00");

  assert.equal(isComplete(active, now), true);
  assert.equal(currentStreak([active], now), 0);
  assert.equal(currentStreak([yesterday, active], now), 1);

  const ended = endFast(active, now);
  assert.equal(currentStreak([yesterday, ended], now), 2);
});

test("streaks use each fast's saved goal when a duration is corrected", () => {
  const yesterday = session("2026-11-20T19:00:00", "2026-11-21T07:00:00", 12);
  const today = session("2026-11-21T18:00:00", "2026-11-22T08:00:00", 14.5);
  const now = new Date("2026-11-22T09:00:00");

  assert.equal(currentStreak([yesterday, today], now), 1);

  const corrected = correctSession(today, today.startedAt, "2026-11-22T08:30:00", now);
  assert.equal(currentStreak([yesterday, corrected], now), 2);

  const shortened = correctSession(corrected, corrected.startedAt, "2026-11-22T08:29:59.999", now);
  assert.equal(currentStreak([yesterday, shortened], now), 1);
});

test("moving a corrected end time to the previous day recalculates the streak", () => {
  const sessions = [
    session("2026-11-17T18:00:00", "2026-11-18T07:00:00"),
    session("2026-11-18T22:00:00", "2026-11-19T01:00:00", 1),
    session("2026-11-19T18:00:00", "2026-11-20T07:00:00"),
  ];
  const now = new Date("2026-11-20T12:00:00");

  assert.equal(currentStreak(sessions, now), 3);
  sessions[1] = correctSession(sessions[1], sessions[1].startedAt, "2026-11-18T23:00:00", now);
  assert.equal(isComplete(sessions[1]), true);
  assert.equal(currentStreak(sessions, now), 1);
});

test("multiple completed fasts on one day count as one streak day", () => {
  const sessions = [
    session("2026-09-25T18:00:00", "2026-09-26T07:00:00"),
    session("2026-09-26T08:00:00", "2026-09-26T21:00:00"),
    session("2026-09-26T22:00:00", "2026-09-27T11:00:00"),
  ];

  assert.equal(currentStreak(sessions, new Date("2026-09-27T12:00:00")), 2);
});

test("deletion breaks a streak only when the day has no other qualifying fast", () => {
  const sessions = [
    session("2026-11-17T18:00:00", "2026-11-18T07:00:00"),
    session("2026-11-18T18:00:00", "2026-11-19T07:00:00"),
    session("2026-11-19T18:00:00", "2026-11-20T07:00:00"),
  ];
  const now = new Date("2026-11-20T12:00:00");

  assert.equal(currentStreak(sessions, now), 3);
  sessions[1] = deleteSession(sessions[1], now);
  assert.equal(currentStreak(sessions, now), 1);

  const anotherFastThatDay = session("2026-11-19T08:00:00", "2026-11-19T10:00:00", 2);
  assert.equal(currentStreak([...sessions, anotherFastThatDay], now), 3);
});

test("keeps a streak across year and leap-day boundaries", () => {
  const sessions = [
    session("2026-12-30T18:00:00", "2026-12-31T07:00:00"),
    session("2026-12-31T18:00:00", "2027-01-01T07:00:00"),
  ];

  assert.equal(currentStreak(sessions, new Date("2027-01-01T12:00:00")), 2);
  assert.equal(currentStreak(sessions, new Date("2027-01-02T12:00:00")), 2);
  assert.equal(currentStreak(sessions, new Date("2027-01-03T12:00:00")), 0);

  const leapDaySessions = [
    session("2028-02-27T18:00:00", "2028-02-28T07:00:00"),
    session("2028-02-28T18:00:00", "2028-02-29T07:00:00"),
    session("2028-02-29T18:00:00", "2028-03-01T07:00:00"),
  ];
  assert.equal(currentStreak(leapDaySessions, new Date("2028-03-01T12:00:00")), 3);
});

test("streak days follow local dates rather than UTC midnight", () => {
  const previousTimeZone = process.env.TZ;
  process.env.TZ = "America/New_York";

  try {
    const sessions = [
      session("2026-11-25T22:00:00.000Z", "2026-11-25T23:30:00.000Z", 1),
      session("2026-11-26T03:00:00.000Z", "2026-11-26T04:30:00.000Z", 1),
    ];

    assert.equal(currentStreak(sessions, new Date("2026-11-26T13:00:00.000Z")), 1);
  } finally {
    if (previousTimeZone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = previousTimeZone;
    }
  }
});

test("keeps a streak across spring and autumn daylight-saving changes", () => {
  const previousTimeZone = process.env.TZ;
  process.env.TZ = "America/New_York";

  try {
    const autumnSessions = [
      session("2026-10-30T20:00:00", "2026-10-31T10:00:00"),
      session("2026-10-31T20:00:00", "2026-11-01T10:00:00"),
      session("2026-11-01T20:00:00", "2026-11-02T10:00:00"),
    ];

    assert.equal(currentStreak(autumnSessions, new Date("2026-11-02T12:00:00")), 3);

    const springSessions = [
      session("2026-03-06T20:00:00", "2026-03-07T10:00:00"),
      session("2026-03-07T20:00:00", "2026-03-08T10:00:00"),
      session("2026-03-08T20:00:00", "2026-03-09T10:00:00"),
    ];
    assert.equal(currentStreak(springSessions, new Date("2026-03-09T12:00:00")), 3);
  } finally {
    if (previousTimeZone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = previousTimeZone;
    }
  }
});

test("formats elapsed time for timer and history displays", () => {
  assert.equal(formatDuration((13 * 60 * 60 + 4 * 60 + 9) * 1000), "13:04:09");
  assert.equal(formatHoursAndMinutes((100 * 60 * 60 + 4 * 60 + 9) * 1000), "100:04");
});

test("duration displays roll over only when a full hour has elapsed", () => {
  const hour = 60 * 60 * 1000;

  assert.equal(formatDuration(hour - 1), "00:59:59");
  assert.equal(formatHoursAndMinutes(hour - 1), "00:59");
  assert.equal(formatDuration(hour), "01:00:00");
  assert.equal(formatHoursAndMinutes(hour), "01:00");
});

test("normalizes fasting targets to safe half-hour increments", () => {
  assert.equal(normalizeTargetHours("14.2"), 14);
  assert.equal(normalizeTargetHours("14.25"), 14.5);
  assert.equal(normalizeTargetHours(14.3), 14.5);
  assert.equal(normalizeTargetHours(14.75), 15);
  assert.equal(normalizeTargetHours(0), 1);
  assert.equal(normalizeTargetHours(100), 48);
  assert.equal(normalizeTargetHours("not a number"), 13);
  assert.equal(normalizeTargetHours(null), 13);
  assert.equal(normalizeTargetHours("  "), 13);
});

test("non-numeric target types fall back to the default goal", () => {
  for (const value of [false, true, [], [14.5], {}]) {
    assert.equal(normalizeTargetHours(value), 13);
  }
});

test("non-finite targets use the default goal rather than the range limits", () => {
  for (const value of [Infinity, -Infinity, "Infinity", "-Infinity", "1e309"]) {
    assert.equal(normalizeTargetHours(value), 13);
  }
});

test("captures the selected goal and exact start time without rounding", () => {
  const fast = startFast(new Date("2026-06-14T22:00:12.345Z"), 14.5);

  assert.equal(fast.targetHours, 14.5);
  assert.equal(fast.startedAt, "2026-06-14T22:00:12.345Z");
});

test("starting a fast captures a normalized goal for invalid or out-of-range input", () => {
  const now = new Date("2026-11-02T18:00:00.000Z");

  for (const [input, expected] of [[0, 1], [100, 48], [false, 13], ["14.3", 14.5]]) {
    const fast = startFast(now, input);
    assert.equal(fast.targetHours, expected);
  }
});

test("creates session ids without requiring secure-context randomUUID", () => {
  const id = createSessionId(new Date("2026-06-14T22:00:00.000Z"), {});

  assert.match(id, /^fast-/);
});

test("session ids stay distinct when generated at the same timestamp", () => {
  const now = new Date("2026-11-16T18:00:00.000Z");

  for (const cryptoProvider of [globalThis.crypto, {}]) {
    const first = createSessionId(now, cryptoProvider);
    const second = createSessionId(now, cryptoProvider);
    assert.notEqual(first, second);
  }
});

test("corrects a completed session without changing its identity, target, or original record", () => {
  const original = Object.freeze(
    session("2026-06-14T23:00:00.000Z", "2026-06-15T11:00:00.000Z", 13),
  );
  const corrected = correctSession(
    original,
    "2026-06-14T22:30:12.345Z",
    "2026-06-15T12:00:54.321Z",
    new Date("2026-06-15T13:00:00.000Z"),
  );

  assert.equal(corrected.id, original.id);
  assert.equal(corrected.targetHours, 13);
  assert.equal(corrected.startedAt, "2026-06-14T22:30:12.345Z");
  assert.equal(corrected.endedAt, "2026-06-15T12:00:54.321Z");
  assert.equal(corrected.updatedAt, "2026-06-15T13:00:00.000Z");
  assert.equal(isComplete(corrected), true);
});

test("correcting a fast counts the repeated autumn hour", () => {
  const original = session("2026-11-01T01:30:00-04:00", "2026-11-01T02:00:00-05:00", 1);
  const corrected = correctSession(
    original,
    original.startedAt,
    "2026-11-01T01:30:00-05:00",
    new Date("2026-11-01T02:30:00-05:00"),
  );

  assert.equal(durationMs(corrected), 60 * 60 * 1000);
  assert.equal(isComplete(corrected), true);
  assert.equal(corrected.targetHours, 1);
  assert.equal(original.endedAt, "2026-11-01T02:00:00-05:00");
});

test("a correction cannot end or alter a running fast", () => {
  const active = startFast(new Date("2026-10-07T18:00:00.000Z"), 13);
  const original = { ...active };
  const now = new Date("2026-10-08T06:00:00.000Z");

  assert.throws(
    () => correctSession(active, "2026-10-07T17:00:00.000Z", now.toISOString(), now),
    /An active fast cannot be corrected/,
  );
  assert.deepEqual(active, original);
  assert.equal(durationMs(active, now), 12 * 60 * 60 * 1000);
  assert.equal(isComplete(active, now), false);
});

test("shortening a fast below its goal removes goal completion", () => {
  const original = session("2026-09-15T18:00:00.000Z", "2026-09-16T08:00:00.000Z", 13);
  assert.equal(isComplete(original), true);

  const corrected = correctSession(
    original,
    original.startedAt,
    "2026-09-16T06:00:00.000Z",
    new Date("2026-09-16T09:00:00.000Z"),
  );

  assert.equal(corrected.id, original.id);
  assert.equal(corrected.targetHours, 13);
  assert.equal(durationMs(corrected), 12 * 60 * 60 * 1000);
  assert.equal(isComplete(corrected), false);
  assert.equal(original.endedAt, "2026-09-16T08:00:00.000Z");
});

test("rejects corrections ending at or before the start without changing the saved fast", () => {
  const completed = session("2026-06-14T23:00:00.000Z", "2026-06-15T11:00:00.000Z");
  const original = { ...completed };
  const now = new Date("2026-06-15T12:00:00.000Z");

  for (const endedAt of [completed.startedAt, "2026-06-14T22:59:59.999Z"]) {
    assert.throws(
      () => correctSession(completed, completed.startedAt, endedAt, now),
      /End time must be after start time/,
    );
    assert.deepEqual(completed, original);
  }
});

test("missing or invalid correction timestamps leave the original fast unchanged", () => {
  const completed = session("2026-09-17T18:00:00.000Z", "2026-09-18T07:00:00.000Z");
  const original = { ...completed };
  const now = new Date("2026-09-18T08:00:00.000Z");

  for (const [startedAt, endedAt] of [
    ["", completed.endedAt],
    [completed.startedAt, ""],
    [null, completed.endedAt],
    [completed.startedAt, null],
    [undefined, completed.endedAt],
    [completed.startedAt, undefined],
    ["not-a-date", completed.endedAt],
    [completed.startedAt, "2026-09-18T25:00:00.000Z"],
  ]) {
    assert.throws(
      () => correctSession(completed, startedAt, endedAt, now),
      /Enter valid start and end times/,
    );
    assert.deepEqual(completed, original);
  }
});

test("deleted sessions do not affect dashboard statistics", () => {
  const completed = session("2026-06-14T22:00:00.000Z", "2026-06-15T11:00:00.000Z");
  const deleted = deleteSession(completed, new Date("2026-06-15T12:00:00.000Z"));

  assert.equal(summarize([deleted]).completedFasts, 0);
  assert.equal(summarize([deleted]).totalHours, 0);
});

test("does not allow an active fast to be deleted", () => {
  const active = startFast(new Date("2026-06-14T22:00:00.000Z"), 14.5);
  const original = { ...active };

  assert.throws(
    () => deleteSession(active, new Date("2026-06-15T08:00:00.000Z")),
    /An active fast cannot be deleted/,
  );
  assert.deepEqual(active, original);
});

test("deletion preserves the original record and repeated deletion preserves its time", () => {
  const completed = Object.freeze(
    session("2026-10-21T18:00:00.000Z", "2026-10-22T07:00:00.000Z"),
  );
  const deleted = deleteSession(completed, new Date("2026-10-22T08:00:00.000Z"));
  const original = { ...deleted };

  assert.throws(
    () => deleteSession(deleted, new Date("2026-10-23T08:00:00.000Z")),
    /Fast has already been deleted/,
  );
  assert.deepEqual(deleted, original);
});

test("a deleted fast is identified correctly when a correction is rejected", () => {
  const completed = session("2026-10-19T18:00:00.000Z", "2026-10-20T07:00:00.000Z");
  const deleted = deleteSession(completed, new Date("2026-10-20T08:00:00.000Z"));
  const original = { ...deleted };

  assert.throws(
    () => correctSession(deleted, deleted.startedAt, deleted.endedAt),
    /A deleted fast cannot be corrected/,
  );
  assert.deepEqual(deleted, original);
});

test("a correction ending exactly now can reach the goal", () => {
  const completed = session("2026-11-04T18:00:00.000Z", "2026-11-05T06:00:00.000Z");
  const now = new Date("2026-11-05T07:00:00.000Z");
  const corrected = correctSession(completed, completed.startedAt, now.toISOString(), now);

  assert.equal(corrected.endedAt, now.toISOString());
  assert.equal(corrected.updatedAt, now.toISOString());
  assert.equal(isComplete(corrected), true);
  assert.equal(completed.endedAt, "2026-11-05T06:00:00.000Z");
});

test("a valid correction succeeds after a rejected future end time", () => {
  const completed = session("2026-11-08T18:00:00.000Z", "2026-11-09T06:00:00.000Z");
  const original = { ...completed };
  const now = new Date("2026-11-09T08:00:00.000Z");

  assert.throws(
    () => correctSession(completed, completed.startedAt, "2026-11-09T09:00:00.000Z", now),
    /cannot end in the future/,
  );
  const corrected = correctSession(completed, completed.startedAt, "2026-11-09T07:00:00.000Z", now);

  assert.equal(corrected.endedAt, "2026-11-09T07:00:00.000Z");
  assert.equal(isComplete(corrected), true);
  assert.deepEqual(completed, original);
});

test("rejects corrections ending even one millisecond in the future", () => {
  const completed = session("2026-06-14T23:00:00.000Z", "2026-06-15T11:00:00.000Z");

  assert.throws(
    () =>
      correctSession(
        completed,
        completed.startedAt,
        "2026-06-15T13:00:00.001Z",
        new Date("2026-06-15T13:00:00.000Z"),
      ),
    /cannot end in the future/,
  );
});
