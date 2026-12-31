import { defineRpcContract } from '@get-bb/plugin-sdk';
import { z } from 'zod';
import {
  itemContentInputSchema,
  itemContentPageSchema,
  summarySchema,
  threadRequestSchema,
  threadSummaryResultSchema,
} from './state';
export {
  summarySchema,
  threadIdSchema,
  threadRequestSchema,
  threadStateSchema,
  type Summary,
  type ThreadState,
} from './state';

const binary = z.object({ binaryPath: z.string().max(4096).nullable() }).strict();
const etag = z.string().max(1024).nullable();
export const sessionReferenceSchema = z.string().regex(/^[A-Za-z0-9_-]{1,160}$/);
export const errorSchema = z
  .object({
    status: z.literal('error'),
    httpStatus: z.number().int().min(400).max(599),
    code: z.string(),
    message: z.string(),
  })
  .strict();
export type HostErrorResult = z.infer<typeof errorSchema>;
export const statusSchema = z.discriminatedUnion('state', [
  z.object({ state: z.literal('installing') }).strict(),
  z.object({ state: z.literal('ready'), version: z.string() }).strict(),
  z.object({ state: z.literal('missing') }).strict(),
  z.object({ state: z.literal('failed'), message: z.string() }).strict(),
]);
export type HostStatus = z.infer<typeof statusSchema>;
const sessionReference = {
  sessionId: sessionReferenceSchema,
  legacyPi: z.literal(true).optional(),
};
const sessionTargetSchema = binary.extend(sessionReference).strict();
export type SessionTarget = z.infer<typeof sessionTargetSchema>;
const analysisInput = sessionTargetSchema.extend({ ifNoneMatch: etag });
const notModified = z.object({ status: z.literal('notModified'), etag: z.string() }).strict();
const transferId = z.string().uuid();
export const MAX_PIECE_BYTES = 4 * 1024 * 1024;
export const MAX_ANALYSIS_BYTES = 64 * 1024 * 1024;
export const MAX_PIECES = Math.ceil(MAX_ANALYSIS_BYTES / MAX_PIECE_BYTES);
const analysisPiece = z.string().max(4 * Math.ceil(MAX_PIECE_BYTES / 3));

export const rpcContract = defineRpcContract({
  threadLabels: {
    input: z.object({ threadIds: z.array(z.string()) }).strict(),
    output: z.record(z.string(), z.string()),
  },
  threadSummary: { input: threadRequestSchema, output: threadSummaryResultSchema },
});

export const hostContract = defineRpcContract({
  status: {
    input: binary.extend({ retry: z.boolean().optional() }),
    output: statusSchema,
    experimental_retryable: true,
  },
  findSession: {
    input: binary
      .extend({
        harness: z.enum(['pi', 'claude-code', 'codex', 'opencode']),
        providerThreadId: z.string().min(1).max(256),
      })
      .strict(),
    output: z.union([
      z.object({ found: z.literal(true), ...sessionReference }).strict(),
      z.object({ found: z.literal(false) }).strict(),
      errorSchema,
    ]),
    experimental_retryable: true,
  },
  openAnalysis: {
    input: analysisInput,
    output: z.union([
      notModified,
      errorSchema,
      z
        .object({
          status: z.literal('ok'),
          etag: z.string(),
          transferId,
          pieceCount: z.number().int().positive(),
          firstPiece: analysisPiece,
        })
        .strict(),
    ]),
  },
  itemContent: {
    input: sessionTargetSchema.extend(itemContentInputSchema.shape),
    output: z.union([itemContentPageSchema.extend({ status: z.literal('ok') }), errorSchema]),
  },
  readAnalysisPiece: {
    input: z.object({ transferId, index: z.number().int().nonnegative() }).strict(),
    output: z.union([
      z.object({ piece: analysisPiece }).strict(),
      z.object({ expired: z.literal(true) }).strict(),
    ]),
    experimental_retryable: true,
  },
  closeAnalysisTransfer: {
    input: z.object({ transferId }).strict(),
    output: z.object({ closed: z.literal(true) }).strict(),
    experimental_retryable: true,
  },
  summary: {
    input: analysisInput,
    output: z.union([
      notModified,
      errorSchema,
      z.object({ status: z.literal('ok'), etag: z.string(), summary: summarySchema }).strict(),
    ]),
    experimental_retryable: true,
  },
});
