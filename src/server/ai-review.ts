import type { TSchema } from '@sinclair/typebox';
import { reviewHeader, type AiReview } from '../contracts/ai-review.js';
import type { Actor } from '../contracts/profile.js';
import { codexOutputSchema, EXTRACTION_MODEL, localAarModel } from './ai-settings.js';
import { AppError } from './errors.js';
import { fingerprint } from './integrity.js';

type Task = {
  operation: AiReview['operation'];
  instruction: string;
  prompt: string;
  data: unknown;
  schema?: TSchema;
  local?: boolean;
};

// The display copy must be the exact packet in the worker's prompt, not a
// second, potentially narrower interpretation of what the model will see.
export function aiPreview(actor: Actor, command: unknown, build: () => Task): AiReview {
  try {
    const { operation, instruction, prompt, data, schema, local } = build();
    const packet = JSON.stringify(data);
    if (!packet || !prompt.includes(packet)) throw new Error('Packet mismatch.');
    const review: Omit<AiReview, 'hash'> = {
      operation,
      destination: local ? 'local' : 'subscription',
      model: local ? localAarModel : EXTRACTION_MODEL,
      instruction,
      prompt,
      data: packet,
      outputSchema: schema ? JSON.stringify(local ? schema : codexOutputSchema(schema)) : null,
    };
    return { ...review, hash: fingerprint({ actor: actor.id, command, review }) };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      400,
      'AI_PREVIEW_UNAVAILABLE',
      'The AI request cannot be prepared within the supported limits. Nothing was sent. Continue manually or narrow the material.',
    );
  }
}

export type AiApproval = (current: AiReview) => void;

// Installed on every HTTP command that can queue a provider request. The
// service runs the gate in the write transaction, after checking for replays.
export function requireAiReview(request: { headers: Record<string, unknown> }): AiApproval {
  const approved = request.headers[reviewHeader];
  return (current) => {
    if (approved !== current.hash)
      throw new AppError(
        409,
        'AI_REVIEW_REQUIRED',
        'Review this AI request and its destination before sending. Nothing was queued.',
      );
  };
}
