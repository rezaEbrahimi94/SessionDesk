import { z } from "zod";
import { nameMaxLength, reasonMaxLength } from "./policy.ts";

// The consultation wire format. These schemas validate requests, validate
// rows read from PostgreSQL, and generate the OpenAPI document and the typed
// browser client (npm run contracts).

// Ids and versions are UUID strings with their own types, so one cannot be
// passed where another is expected.
export const consultationIdSchema = z.uuid().brand<"ConsultationId">();
type ConsultationId = z.infer<typeof consultationIdSchema>;

// PostgreSQL issues a fresh random UUID for every committed change to a
// booking. HTTP carries it as an entity tag (see version.ts).
export const versionSchema = z.uuidv4().brand<"Version">();
export type Version = z.infer<typeof versionSchema>;

/** A write names one booking and the version the caller last read. */
export type ConsultationRef = {
  readonly id: ConsultationId;
  readonly version: Version;
};

const textField = (limit: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(limit)
    .refine((value) => !value.includes("\0"));
const name = textField(nameMaxLength);
const instant = z.iso
  .datetime({ offset: true })
  .refine((value) => Number.isFinite(Date.parse(value)), "Invalid timestamp")
  .transform((value) => new Date(value).toISOString());

export const bookingSchema = z.strictObject({
  request_id: z.uuid(),
  first_name: name,
  last_name: name,
  reason: textField(reasonMaxLength),
  scheduled_at: instant,
});
export type CreateConsultationInput = z.infer<typeof bookingSchema>;

export const bookingDetailsSchema = bookingSchema.omit({ request_id: true });
export type ConsultationDetails = z.infer<typeof bookingDetailsSchema>;

export const changeSchema = z.union([
  z.strictObject({ scheduled_at: instant }),
  z.strictObject({ completed: z.boolean() }),
]);
export type UpdateConsultationInput = z.infer<typeof changeSchema>;

export const consultationSchema = z.strictObject({
  id: consultationIdSchema,
  version: versionSchema,
  first_name: z.string(),
  last_name: z.string(),
  reason: z.string(),
  scheduled_at: z.iso.datetime({ offset: true }),
  completed: z.boolean(),
});
export type Consultation = z.infer<typeof consultationSchema>;

export const consultationPageSchema = z.strictObject({
  items: z.array(consultationSchema),
  hasNext: z.boolean(),
});
export type ConsultationPage = z.infer<typeof consultationPageSchema>;
