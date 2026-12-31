import { z } from 'zod';
import { CONTEXT_ITEM_KINDS } from './context-item-kinds';

export const threadIdSchema = z
  .string()
  .regex(/^thr_[A-Za-z0-9]+$/)
  .max(160);
/**
 * The agent's session ID (a digest for OpenCode), if the server resolved the identity. The app uses
 * it to avoid keeping one session's figures for another.
 */
const session = z.string().optional();
export const threadStateSchema = z.discriminatedUnion('state', [
  z.object({ state: z.literal('unknownThread') }).strict(),
  z.object({ state: z.literal('unsupportedAgent'), providerId: z.string() }).strict(),
  z.object({ state: z.literal('noEnvironment') }).strict(),
  z.object({ state: z.literal('noSession') }).strict(),
  z.object({ state: z.literal('installing'), session }).strict(),
  z.object({ state: z.literal('binaryMissing'), session }).strict(),
  z.object({ state: z.literal('startFailed'), message: z.string(), session }).strict(),
  z
    .object({ state: z.literal('sessionNotFound'), providerThreadId: z.string().nullable() })
    .strict(),
  z
    .object({
      state: z.literal('error'),
      httpStatus: z.number().int().min(400).max(599),
      code: z.string(),
      message: z.string(),
      session,
    })
    .strict(),
]);
export type ThreadState = z.infer<typeof threadStateSchema>;

export const itemContentInputSchema = z.object({
  nativeSessionId: z.string().min(1).max(4096),
  itemId: z.string().min(1).max(4096),
  cursor: z
    .string()
    .regex(/^\d{1,20}\.[0-9a-f]{64}$/)
    .nullable(),
});
export const threadItemContentSchema = itemContentInputSchema.extend({ threadId: threadIdSchema });
export const itemContentPageSchema = z.strictObject({
  text: z.string().max(8192),
  nextCursor: itemContentInputSchema.shape.cursor,
});

export const contextItemKind = z.enum(CONTEXT_ITEM_KINDS);

const compositionSchema = z.strictObject({
  segments: z
    .array(z.strictObject({ kind: contextItemKind, tokens: z.number().int().positive().safe() }))
    .min(1)
    .max(contextItemKind.options.length),
  incomplete: z.boolean(),
});
export type ContextComposition = z.infer<typeof compositionSchema>;

export const summarySchema = z
  .object({
    callCount: z.number().int().nonnegative(),
    compactionCount: z.number().int().nonnegative(),
    latestInputTokens: z.number().int().nonnegative().safe().nullable(),
    peakInputTokens: z.number().int().nonnegative().safe().nullable(),
    latestComposition: compositionSchema.optional(),
  })
  .strict();
export type Summary = z.infer<typeof summarySchema>;
const usageSchema = z
  .object({ usedTokens: z.number().nonnegative(), contextWindowTokens: z.number().nonnegative() })
  .strict()
  .nullable();
export const threadRequestSchema = z
  .object({ threadId: threadIdSchema, ifNoneMatch: z.string().max(1024).nullable() })
  .strict();
export const threadSummaryResultSchema = z.union([
  z
    .object({
      state: z.literal('ok'),
      etag: z.string(),
      summary: summarySchema,
      usage: usageSchema,
      session,
    })
    .strict(),
  z
    .object({ state: z.literal('notModified'), etag: z.string(), usage: usageSchema, session })
    .strict(),
  threadStateSchema,
]);
export type ThreadSummaryResult = z.infer<typeof threadSummaryResultSchema>;
export type ThreadSummaryData = Extract<ThreadSummaryResult, { state: 'ok' }>;
