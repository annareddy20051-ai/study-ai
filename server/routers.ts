import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import * as db from "./db";
import { invokeLLM } from "./_core/llm";

// ============================================================================
// MATERIALS ROUTER
// ============================================================================
const materialsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const materials = await db.getStudyMaterialsByUserId(ctx.user.id);
    return materials || [];
  }),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(1),
        subject: z.string().min(1),
        fileUrl: z.string(),
        fileKey: z.string(),
        fileType: z.enum(["pdf", "txt", "docx"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const result = await db.createStudyMaterial({
        userId: ctx.user.id,
        title: input.title,
        subject: input.subject,
        fileUrl: input.fileUrl,
        fileKey: input.fileKey,
        fileType: input.fileType,
      });
      return result;
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const material = await db.getStudyMaterialById(input.id);
      if (!material || material.userId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }
      return material;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const material = await db.getStudyMaterialById(input.id);
      if (!material || material.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }
      await db.deleteStudyMaterial(input.id);
      return { success: true };
    }),
});

// ============================================================================
// SUMMARIES ROUTER
// ============================================================================
const summariesRouter = router({
  generate: protectedProcedure
    .input(z.object({ materialId: z.number(), content: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const material = await db.getStudyMaterialById(input.materialId);
      if (!material || material.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const prompt = `Create a structured markdown summary of the following study material. Include:
- Topic Overview
- Key Concepts
- Important Definitions
- Core Principles
- Bullet-point Revision Notes

Material:
${input.content}`;

      const response = await invokeLLM({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: prompt }],
      });

      const summaryContent = 
        response.choices[0]?.message?.content && typeof response.choices[0].message.content === 'string'
          ? response.choices[0].message.content
          : "";

      const result = await db.createSummary({
        materialId: input.materialId,
        userId: ctx.user.id,
        content: summaryContent,
      });

      return { content: summaryContent };
    }),

  getBySummaryId: protectedProcedure
    .input(z.object({ materialId: z.number() }))
    .query(async ({ ctx, input }) => {
      const material = await db.getStudyMaterialById(input.materialId);
      if (!material || material.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }
      const summary = await db.getSummaryByMaterialId(input.materialId);
      return summary || null;
    }),
});

// ============================================================================
// FLASHCARDS ROUTER
// ============================================================================
const flashcardsRouter = router({
  generate: protectedProcedure
    .input(z.object({ materialId: z.number(), content: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const material = await db.getStudyMaterialById(input.materialId);
      if (!material || material.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const prompt = `Generate 10-15 flashcard question-answer pairs from the following study material. 
Format as JSON array with objects containing: { "question": "...", "answer": "...", "difficulty": "easy|medium|hard" }

Material:
${input.content}`;

      const response = await invokeLLM({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: prompt }],
      });

      const responseText = 
        response.choices[0]?.message?.content && typeof response.choices[0].message.content === 'string'
          ? response.choices[0].message.content
          : "[]";
      
      const jsonMatch = responseText.match(/\[\s*\{[\s\S]*\}\s*\]/);
      const cards = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

      const setResult = await db.createFlashcardSet({
        materialId: input.materialId,
        userId: ctx.user.id,
        title: `Flashcards - ${material.title}`,
        cardCount: cards.length,
      });

      const cardData = cards.map((card: any) => ({
        setId: (setResult as any).insertId,
        question: card.question,
        answer: card.answer,
        difficulty: card.difficulty || "medium",
      }));

      await db.createFlashcards(cardData);

      return { setId: (setResult as any).insertId, cardCount: cards.length };
    }),

  getSet: protectedProcedure
    .input(z.object({ setId: z.number() }))
    .query(async ({ ctx, input }) => {
      const set = await db.getFlashcardSetById(input.setId);
      if (!set || set.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }
      const cards = await db.getFlashcardsBySetId(input.setId);
      return { set, cards };
    }),

  listSets: protectedProcedure.query(async ({ ctx }) => {
    const sets = await db.getFlashcardSetsByUserId(ctx.user.id);
    return sets || [];
  }),

  updateProgress: protectedProcedure
    .input(z.object({ cardId: z.number(), mastered: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      await db.updateFlashcardMastered(input.cardId, input.mastered);
      return { success: true };
    }),
});

// ============================================================================
// QUIZZES ROUTER
// ============================================================================
const quizzesRouter = router({
  generate: protectedProcedure
    .input(
      z.object({
        materialId: z.number(),
        content: z.string(),
        quizType: z.enum(["mcq", "truefalse", "shortanswer"]),
        questionCount: z.number().min(1).max(20),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const material = await db.getStudyMaterialById(input.materialId);
      if (!material || material.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      let prompt = "";
      if (input.quizType === "mcq") {
        prompt = `Generate ${input.questionCount} multiple-choice questions from the material. 
Format as JSON array with objects: { "question": "...", "options": ["A", "B", "C", "D"], "correctAnswer": "A" }

Material:
${input.content}`;
      } else if (input.quizType === "truefalse") {
        prompt = `Generate ${input.questionCount} true/false questions from the material.
Format as JSON array with objects: { "question": "...", "correctAnswer": "true|false" }

Material:
${input.content}`;
      } else {
        prompt = `Generate ${input.questionCount} short-answer questions from the material.
Format as JSON array with objects: { "question": "...", "correctAnswer": "..." }

Material:
${input.content}`;
      }

      const response = await invokeLLM({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: prompt }],
      });

      const responseText = 
        response.choices[0]?.message?.content && typeof response.choices[0].message.content === 'string'
          ? response.choices[0].message.content
          : "[]";
      
      const jsonMatch = responseText.match(/\[\s*\{[\s\S]*\}\s*\]/);
      const questions = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

      const sessionResult = await db.createQuizSession({
        materialId: input.materialId,
        userId: ctx.user.id,
        quizType: input.quizType,
        score: 0,
        totalQuestions: questions.length,
      });

      const questionData = questions.map((q: any) => ({
        sessionId: (sessionResult as any).insertId,
        question: q.question,
        options: q.options || [],
        correctAnswer: q.correctAnswer,
      }));

      await db.createQuizQuestions(questionData);

      return { sessionId: (sessionResult as any).insertId, questions };
    }),

  submit: protectedProcedure
    .input(
      z.object({
        sessionId: z.number(),
        answers: z.array(z.object({ questionId: z.number(), answer: z.string() })),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const questions = await db.getQuizQuestionsBySessionId(input.sessionId);
      let correctCount = 0;

      for (const answer of input.answers) {
        const question = questions.find((q) => q.id === answer.questionId);
        if (question && question.correctAnswer.toLowerCase() === answer.answer.toLowerCase()) {
          correctCount++;
        }
      }

      const score = Math.round((correctCount / questions.length) * 100);

      // Update performance stats
      const stats = await db.getOrCreatePerformanceStats(ctx.user.id);
      const newAverage =
        stats.totalQuizzes === 0
          ? score
          : (parseFloat(stats.averageScore.toString()) * stats.totalQuizzes + score) / (stats.totalQuizzes + 1);

      await db.updatePerformanceStats(ctx.user.id, {
        totalQuizzes: stats.totalQuizzes + 1,
        averageScore: newAverage.toString(),
        totalSessionsCompleted: stats.totalSessionsCompleted + 1,
      });

      return { score, correctCount, totalQuestions: questions.length };
    }),

  getHistory: protectedProcedure.query(async ({ ctx }) => {
    const sessions = await db.getQuizSessionsByUserId(ctx.user.id);
    return sessions || [];
  }),
});

// ============================================================================
// SCHEDULES ROUTER
// ============================================================================
const schedulesRouter = router({
  generate: protectedProcedure
    .input(z.object({ subject: z.string(), content: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const prompt = `Create a personalized 7-day study schedule for the following subject and material.
Format as JSON array with objects: { "day": 1-7, "topic": "...", "duration": 60, "focusTopic": "...", "tips": "..." }

Subject: ${input.subject}
Material:
${input.content}`;

      const response = await invokeLLM({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: prompt }],
      });

      const responseText = 
        response.choices[0]?.message?.content && typeof response.choices[0].message.content === 'string'
          ? response.choices[0].message.content
          : "[]";
      
      const jsonMatch = responseText.match(/\[\s*\{[\s\S]*\}\s*\]/);
      const schedule = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

      const today = new Date();
      const scheduleIds = [];

      for (const item of schedule) {
        const scheduledDate = new Date(today);
        scheduledDate.setDate(scheduledDate.getDate() + (item.day - 1));

        const result = await db.createStudySchedule({
          userId: ctx.user.id,
          subject: input.subject,
          scheduledDate,
          duration: item.duration || 60,
          focusTopic: item.focusTopic || item.topic,
        });
        scheduleIds.push((result as any).insertId);
      }

      return { scheduleIds, schedule };
    }),

  getSchedule: protectedProcedure.query(async ({ ctx }) => {
    const schedules = await db.getStudySchedulesByUserId(ctx.user.id);
    return schedules || [];
  }),

  updateStatus: protectedProcedure
    .input(z.object({ scheduleId: z.number(), status: z.enum(["pending", "completed", "skipped"]) }))
    .mutation(async ({ ctx, input }) => {
      await db.updateStudyScheduleStatus(input.scheduleId, input.status);
      return { success: true };
    }),
});

// ============================================================================
// DASHBOARD ROUTER
// ============================================================================
const dashboardRouter = router({
  getStats: protectedProcedure.query(async ({ ctx }) => {
    const stats = await db.getOrCreatePerformanceStats(ctx.user.id);
    const quizzes = await db.getQuizSessionsByUserId(ctx.user.id);
    const materials = await db.getStudyMaterialsByUserId(ctx.user.id);
    const sets = await db.getFlashcardSetsByUserId(ctx.user.id);

    return {
      stats,
      totalMaterials: materials?.length || 0,
      totalFlashcardSets: sets?.length || 0,
      totalQuizzes: quizzes?.length || 0,
      recentQuizzes: quizzes?.slice(0, 5) || [],
    };
  }),
});

// ============================================================================
// MAIN ROUTER
// ============================================================================
export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  materials: materialsRouter,
  summaries: summariesRouter,
  flashcards: flashcardsRouter,
  quizzes: quizzesRouter,
  schedules: schedulesRouter,
  dashboard: dashboardRouter,
});

export type AppRouter = typeof appRouter;
