import { Type, type Static } from '@sinclair/typebox';

export const AiReviewSchema = Type.Object(
  {
    operation: Type.Union(
      (
        ['extraction', 'exercise', 'image', 'interpretation', 'full-report', 'responses'] as const
      ).map((operation) => Type.Literal(operation)),
    ),
    destination: Type.Union([Type.Literal('subscription'), Type.Literal('local')]),
    model: Type.String(),
    instruction: Type.String(),
    prompt: Type.String(),
    data: Type.String(),
    outputSchema: Type.Union([Type.String(), Type.Null()]),
    hash: Type.String({ pattern: '^[a-f0-9]{64}$' }),
  },
  { additionalProperties: false },
);
export type AiReview = Static<typeof AiReviewSchema>;
export const reviewHeader = 'x-ttx-ai-review';
