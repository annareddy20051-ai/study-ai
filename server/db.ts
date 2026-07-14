import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, studyMaterials, summaries, flashcardSets, flashcards, quizSessions, quizQuestions, studySchedules, performanceStats, InsertStudyMaterial, InsertSummary, InsertFlashcardSet, InsertFlashcard, InsertQuizSession, InsertQuizQuestion, InsertStudySchedule, InsertPerformanceStats } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Study Materials Queries
export async function createStudyMaterial(data: InsertStudyMaterial) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(studyMaterials).values(data);
  return result;
}

export async function getStudyMaterialsByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(studyMaterials).where(eq(studyMaterials.userId, userId));
}

export async function getStudyMaterialById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(studyMaterials).where(eq(studyMaterials.id, id)).limit(1);
  return result[0] || null;
}

export async function deleteStudyMaterial(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(studyMaterials).where(eq(studyMaterials.id, id));
}

// Summaries Queries
export async function createSummary(data: InsertSummary) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(summaries).values(data);
}

export async function getSummaryByMaterialId(materialId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(summaries).where(eq(summaries.materialId, materialId)).limit(1);
  return result[0] || null;
}

// Flashcard Sets Queries
export async function createFlashcardSet(data: InsertFlashcardSet) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(flashcardSets).values(data);
}

export async function getFlashcardSetsByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(flashcardSets).where(eq(flashcardSets.userId, userId));
}

export async function getFlashcardSetById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(flashcardSets).where(eq(flashcardSets.id, id)).limit(1);
  return result[0] || null;
}

// Flashcards Queries
export async function createFlashcards(data: InsertFlashcard[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(flashcards).values(data);
}

export async function getFlashcardsBySetId(setId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(flashcards).where(eq(flashcards.setId, setId));
}

export async function updateFlashcardMastered(id: number, mastered: boolean) {
  const db = await getDb();
  if (!db) return;
  await db.update(flashcards).set({ mastered }).where(eq(flashcards.id, id));
}

// Quiz Sessions Queries
export async function createQuizSession(data: InsertQuizSession) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(quizSessions).values(data);
}

export async function getQuizSessionsByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(quizSessions).where(eq(quizSessions.userId, userId));
}

// Quiz Questions Queries
export async function createQuizQuestions(data: InsertQuizQuestion[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(quizQuestions).values(data);
}

export async function getQuizQuestionsBySessionId(sessionId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(quizQuestions).where(eq(quizQuestions.sessionId, sessionId));
}

// Study Schedules Queries
export async function createStudySchedule(data: InsertStudySchedule) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(studySchedules).values(data);
}

export async function getStudySchedulesByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(studySchedules).where(eq(studySchedules.userId, userId));
}

export async function updateStudyScheduleStatus(id: number, status: "pending" | "completed" | "skipped") {
  const db = await getDb();
  if (!db) return;
  await db.update(studySchedules).set({ status }).where(eq(studySchedules.id, id));
}

// Performance Stats Queries
export async function getOrCreatePerformanceStats(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const existing = await db.select().from(performanceStats).where(eq(performanceStats.userId, userId)).limit(1);
  if (existing.length > 0) return existing[0];
  const result = await db.insert(performanceStats).values({ userId });
  return { userId, totalQuizzes: 0, averageScore: 0, totalFlashcards: 0, masteredCount: 0, totalSessionsCompleted: 0 };
}

export async function updatePerformanceStats(userId: number, updates: Partial<InsertPerformanceStats>) {
  const db = await getDb();
  if (!db) return;
  await db.update(performanceStats).set(updates).where(eq(performanceStats.userId, userId));
}
