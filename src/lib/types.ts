export type FoodCategory =
  | "staple"
  | "meat"
  | "veggie"
  | "fruit"
  | "drink"
  | "dessert"
  | "snack"
  | "soup"
  | "other";

export type Confidence = "high" | "medium" | "low";

export type RecognizedItem = {
  name: string;
  category: FoodCategory;
  confidence: Confidence;
  bbox?: [number, number, number, number];
};

export type Meal = "breakfast" | "lunch" | "dinner" | "snack";
export type Mood = "great" | "good" | "ok" | "meh" | "tired";
export type Company = "alone" | "family" | "friends" | "colleagues" | "partner";
export type Place = "home" | "office" | "restaurant" | "onroad";

export type EntryItem = {
  id: string;
  name: string;
  category: FoodCategory;
  emoji: string;
  stickerId?: string;
};

export type Entry = {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  meal: Meal;
  photoId?: string;
  items: EntryItem[];
  mood?: Mood;
  company?: Company;
  place?: Place;
  homemade?: boolean;
  note?: string;
  createdAt: number;
};

export type Sticker = {
  id: string;
  blob: Blob;
  name: string;
  entryItemId?: string;
  date: string;
  method: "api" | "local" | "fallback" | "seed" | "text";
  createdAt: number;
};

export type ImageRecord = { id: string; blob: Blob; createdAt: number };

export type PeriodType = "day" | "week" | "month";

export type JournalBackground = {
  type: "paper" | "color" | "image";
  value: string;
  opacity?: number;
};

export type JournalFrame = "none" | "stitch" | "polaroid" | "tape-corner";

export type JournalElement = {
  id: string;
  type: "sticker" | "label" | "text" | "tape" | "note" | "deco";
  x: number;
  y: number;
  scale: number;
  rotation: number;
  zIndex: number;
  locked?: boolean;
  stickerId?: string;
  linkedEntryItemId?: string;
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  align?: "left" | "center" | "right";
  tapeStyle?: string;
  noteColor?: string;
  decoId?: string;
  [key: string]: unknown;
};

export type JournalPage = {
  id: string;
  periodType: PeriodType;
  periodKey: string;
  background: JournalBackground;
  frame: JournalFrame;
  elements: JournalElement[];
  updatedAt: number;
};

export type GoalFrequency = { kind: "daily" } | { kind: "weekly"; times: number };

export type Goal = {
  id: string;
  name: string;
  icon: string;
  frequency: GoalFrequency;
  startDate: string;
  endDate?: string;
  visibility: "private" | "team";
  checkins: string[]; // dates
  createdAt: number;
};

export type WeightStatus = "normal" | "puffy" | "badsleep" | "period";
export type WeightRecord = { id: string; date: string; value: number; status: WeightStatus };

export type TeamMember = {
  id: string;
  name: string;
  avatar: number;
  isMe?: boolean;
  checkins: string[]; // dates in last weeks
  cheersSent: { date: string; to: string }[];
  newFoods: number;
  stickersThisWeek: number;
  weeklyTaskDone: boolean;
};

export type TeamFeed = { id: string; memberId: string; text: string; time: number };

export type Team = {
  id: string;
  name: string;
  badge: string;
  theme: string;
  size: number;
  code: string;
  members: TeamMember[];
  feed: TeamFeed[];
  nudges: { date: string; to: string }[];
  hideMyRank: boolean;
};

export type PersonaId = "nuomi" | "ayan" | "shenxu";

export type ChatMessage = {
  id: string;
  role: "user" | "buddy";
  text: string;
  meme?: string;
  draft?: { items: string[]; meal: Meal; time: string; status: "pending" | "saved" | "dismissed" };
  safety?: boolean;
  time: number;
};
