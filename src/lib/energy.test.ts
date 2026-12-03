import { describe, expect, it } from "vitest";
import { calcEnergy, calcStreak } from "./energy";

describe("calcEnergy", () => {
  it("没有任何行为时为 0", () => {
    expect(calcEnergy({ checkinDays: [], cheersSent: 0, weeklyTaskDone: false, newFoods: 0 })).toBe(0);
  });

  it("打卡每人每天 10，同一天重复只算一次", () => {
    expect(calcEnergy({ checkinDays: ["2026-12-01", "2026-12-02", "2026-12-02"], cheersSent: 0, weeklyTaskDone: false, newFoods: 0 })).toBe(20);
  });

  it("鼓励 2/次，每周上限 20", () => {
    expect(calcEnergy({ checkinDays: [], cheersSent: 3, weeklyTaskDone: false, newFoods: 0 })).toBe(6);
    expect(calcEnergy({ checkinDays: [], cheersSent: 10, weeklyTaskDone: false, newFoods: 0 })).toBe(20);
    expect(calcEnergy({ checkinDays: [], cheersSent: 99, weeklyTaskDone: false, newFoods: 0 })).toBe(20);
  });

  it("周任务 20，新食物 5/种", () => {
    expect(calcEnergy({ checkinDays: [], cheersSent: 0, weeklyTaskDone: true, newFoods: 0 })).toBe(20);
    expect(calcEnergy({ checkinDays: [], cheersSent: 0, weeklyTaskDone: false, newFoods: 3 })).toBe(15);
  });

  it("组合计算", () => {
    const days = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"];
    expect(calcEnergy({ checkinDays: days, cheersSent: 12, weeklyTaskDone: true, newFoods: 2 })).toBe(70 + 20 + 20 + 10);
  });

  it("负数输入按 0 处理", () => {
    expect(calcEnergy({ checkinDays: [], cheersSent: -5, weeklyTaskDone: false, newFoods: -2 })).toBe(0);
  });
});

describe("calcStreak", () => {
  it("今天已打卡，从今天往回数", () => {
    expect(calcStreak(["2026-12-02", "2026-12-01", "2026-11-30", "2026-11-28"], "2026-12-02")).toBe(3);
  });
  it("今天没打卡，从昨天往回数", () => {
    expect(calcStreak(["2026-12-01", "2026-11-30"], "2026-12-02")).toBe(2);
  });
  it("断了为 0", () => {
    expect(calcStreak(["2026-11-29"], "2026-12-02")).toBe(0);
  });
});
