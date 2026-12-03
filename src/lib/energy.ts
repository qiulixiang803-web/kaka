// 小队「能量」= 打卡积分，与食物无关

export type EnergyInput = {
  checkinDays: string[]; // 本周打卡的日期
  cheersSent: number; // 本周送出鼓励次数
  weeklyTaskDone: boolean;
  newFoods: number; // 本周新食物种类
};

export const ENERGY_RULES = { checkin: 10, cheer: 2, cheerCap: 20, weeklyTask: 20, newFood: 5 } as const;

export function calcEnergy(i: EnergyInput): number {
  const days = new Set(i.checkinDays).size; // 每人每天最多一次
  const cheers = Math.min(Math.max(0, i.cheersSent) * ENERGY_RULES.cheer, ENERGY_RULES.cheerCap);
  return (
    days * ENERGY_RULES.checkin +
    cheers +
    (i.weeklyTaskDone ? ENERGY_RULES.weeklyTask : 0) +
    Math.max(0, i.newFoods) * ENERGY_RULES.newFood
  );
}

/** 连续打卡天数（从今天或昨天往回数） */
export function calcStreak(dates: string[], today: string): number {
  const set = new Set(dates);
  const d = new Date(`${today}T00:00:00`);
  const fmt = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  if (!set.has(fmt(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(fmt(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
