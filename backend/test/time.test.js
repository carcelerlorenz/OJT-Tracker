import { test } from "node:test";
import assert from "node:assert/strict";
import { netHours, estimateFinish, startOfWeek, addDays, nowManila, weekday } from "../src/lib/time.js";

test("netHours subtracts the break", () => {
  assert.equal(netHours("2026-11-06 08:00:00", "2026-11-06 17:00:00", 60), 8);
});

test("netHours handles partial hours", () => {
  assert.equal(netHours("2026-11-06 08:15:00", "2026-11-06 12:00:00", 0), 3.75);
});

test("netHours never goes below zero", () => {
  assert.equal(netHours("2026-11-06 08:00:00", "2026-11-06 08:30:00", 60), 0);
});

test("netHours counts an open log up to 'now'", () => {
  assert.equal(netHours("2026-11-06 08:00:00", null, 0, "2026-11-06 10:30:00"), 2.5);
});

test("nowManila is UTC+8", () => {
  assert.equal(nowManila(new Date("2026-11-06T16:30:00Z")), "2026-11-07 00:30:00");
});

test("weekday and startOfWeek (Monday start)", () => {
  assert.equal(weekday("2026-11-06"), 5); // Friday
  assert.equal(startOfWeek("2026-11-06"), "2026-11-02");
  assert.equal(startOfWeek("2026-11-08"), "2026-11-02"); // Sunday belongs to the week before
});

test("addDays crosses months", () => {
  assert.equal(addDays("2026-11-30", 1), "2026-12-01");
});

test("estimateFinish skips weekends", () => {
  // 16 hours left at 8/day = 2 work days. Friday + (skip Sat/Sun) Monday.
  assert.equal(estimateFinish(16, 8, [1, 2, 3, 4, 5], "2026-11-06"), "2026-11-09");
});

test("estimateFinish rounds partial days up", () => {
  assert.equal(estimateFinish(9, 8, [1, 2, 3, 4, 5], "2026-11-02"), "2026-11-03");
});

test("estimateFinish returns null when done", () => {
  assert.equal(estimateFinish(0, 8, [1, 2, 3, 4, 5], "2026-11-02"), null);
});
