import { Type, type Static } from '@sinclair/typebox';
import { ActorSchema, IdSchema } from './profile.js';

const strict = { additionalProperties: false };
const hash = Type.String({ pattern: '^[a-f0-9]{64}$' });
const pass = Type.String({ pattern: '^[0-9]{8}$' });
export const RoomRequestSchema = Type.Object(
  {
    runId: IdSchema,
    packageHash: hash,
    assignmentHash: hash,
  },
  strict,
);
export const SharedRequestSchema = Type.Object(
  { ...RoomRequestSchema.properties, sharedId: Type.Optional(IdSchema) },
  strict,
);
export const PassesSchema = Type.Object(
  {
    sharedId: IdSchema,
    passes: Type.Array(
      Type.Object(
        {
          role: Type.String({ minLength: 1, maxLength: 120 }),
          pass,
        },
        strict,
      ),
      { minItems: 1, maxItems: 4 },
    ),
  },
  strict,
);
const seat = {
  roleId: IdSchema,
  role: Type.String({ minLength: 1, maxLength: 120 }),
  revision: IdSchema,
};
export const NetworkPassesSchema = Type.Object(
  { passes: Type.Array(Type.Object({ ...seat, pass }, strict), { minItems: 1, maxItems: 4 }) },
  strict,
);
const networkStatus = Type.Object(
  {
    address: Type.String({ minLength: 1, maxLength: 280 }),
    active: Type.Boolean(),
    elsewhere: Type.Boolean(),
    roomId: Type.Union([IdSchema, Type.Null()]),
    seats: Type.Array(
      Type.Object(
        {
          ...seat,
          state: Type.Union([
            Type.Literal('waiting'),
            Type.Literal('joined'),
            Type.Literal('ended'),
          ]),
        },
        strict,
      ),
      { maxItems: 4 },
    ),
  },
  strict,
);
export const RoomStatusSchema = Type.Object(
  {
    active: Type.Boolean(),
    sharedId: Type.Optional(IdSchema),
    network: Type.Optional(networkStatus),
  },
  strict,
);
export const ReplaceNetworkPassSchema = Type.Object(
  { ...RoomRequestSchema.properties, roleId: IdSchema, revision: IdSchema },
  strict,
);
export const CloseNetworkSchema = Type.Object(
  { ...RoomRequestSchema.properties, roomId: IdSchema },
  strict,
);
// A public seat revision prevents a stale tab from writing under a different
// session after another sign-in. It never grants access without the cookie.
export const seatHeader = 'x-ttx-seat';
export const NetworkMeSchema = Type.Object({ actor: ActorSchema, revision: IdSchema }, strict);
export const JoinRoomSchema = Type.Object({ pass }, strict);
export type RoomRequest = Static<typeof RoomRequestSchema>;
export type SharedRequest = Static<typeof SharedRequestSchema>;
export type JoinRoom = Static<typeof JoinRoomSchema>;
export type Passes = Static<typeof PassesSchema>;
export type RoomStatus = Static<typeof RoomStatusSchema>;
export type NetworkPasses = Static<typeof NetworkPassesSchema>;
export type ReplaceNetworkPass = Static<typeof ReplaceNetworkPassSchema>;
export type CloseNetwork = Static<typeof CloseNetworkSchema>;
