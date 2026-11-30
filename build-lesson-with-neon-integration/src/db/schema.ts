import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  unique,
} from "drizzle-orm/pg-core";

export const students = pgTable("students", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  classroom: text("classroom").notNull().default("شعبة أ"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const attempts = pgTable("attempts", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id")
    .notNull()
    .references(() => students.id, { onDelete: "cascade" }),
  score: integer("score").notNull().default(0),
  maxScore: integer("max_score").notNull().default(100),
  startedAt: timestamp("started_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  durationSec: integer("duration_sec").notNull().default(0),
});

export const stationResults = pgTable(
  "station_results",
  {
    id: serial("id").primaryKey(),
    attemptId: integer("attempt_id")
      .notNull()
      .references(() => attempts.id, { onDelete: "cascade" }),
    stationIndex: integer("station_index").notNull(),
    stationKey: text("station_key").notNull(),
    stationTitle: text("station_title").notNull(),
    icon: text("icon").notNull().default("🕌"),
    points: integer("points").notNull().default(0),
    maxPoints: integer("max_points").notNull().default(10),
    tries: integer("tries").notNull().default(1),
    correct: boolean("correct").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [unique("station_results_attempt_station_uniq").on(table.attemptId, table.stationKey)]
);

export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const customSounds = pgTable("custom_sounds", {
  key: text("key").primaryKey(),
  filename: text("filename").notNull(),
  mimeType: text("mime_type").notNull(),
  size: integer("size").notNull(),
  dataBase64: text("data_base64").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export interface CompetitionAnswerRecord {
  option: number;
  correct: boolean;
  points: number;
  responseMs?: number;
  timedOut?: boolean;
}

export const competitions = pgTable("competitions", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  classroom: text("classroom").notNull().default(""),
  status: text("status").notNull().default("lobby"),
  questionIndex: integer("question_index").notNull().default(0),
  durationSec: integer("duration_sec").notNull().default(20),
  questionStartedAt: timestamp("question_started_at", { withTimezone: true }),
  revealStartedAt: timestamp("reveal_started_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const competitionPlayers = pgTable("competition_players", {
  id: serial("id").primaryKey(),
  competitionId: integer("competition_id")
    .notNull()
    .references(() => competitions.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  score: integer("score").notNull().default(0),
  answers: jsonb("answers")
    .$type<Record<string, CompetitionAnswerRecord>>()
    .notNull()
    .default({}),
  joinedAt: timestamp("joined_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
