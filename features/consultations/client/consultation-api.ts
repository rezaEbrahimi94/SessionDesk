import { consultationPageSchema } from "../contracts";
import type { Period } from "../list-query";
import createClient from "openapi-fetch";
import { problemSchema } from "@/lib/http/problem";
import type { paths } from "../api";
import type {
  CreateConsultationInput,
  UpdateConsultationInput,
  ConsultationRef,
  Version,
} from "../contracts";
import { entityTag, versionFromEntityTag } from "../version";

// The browser's only way to the booking API. The types come from the
// generated OpenAPI paths, so a call that breaks the contract does not compile.

const api = createClient<paths>();

export type SaveResult =
  // The version is the booking's new one, or null after a cancellation.
  | { ok: true; version: Version | null }
  // Status 0 means the request never got an answer.
  | { ok: false; status: number; message: string };

export function bookConsultation(
  booking: CreateConsultationInput,
): Promise<SaveResult> {
  return save(() => api.POST("/api/consultations", { body: booking }));
}

export function changeConsultation(
  booking: ConsultationRef,
  change: UpdateConsultationInput,
): Promise<SaveResult> {
  return save(() =>
    api.PATCH("/api/consultations/{id}", {
      params: ifUnchanged(booking),
      body: change,
    }),
  );
}

export function cancelConsultation(
  booking: ConsultationRef,
): Promise<SaveResult> {
  return save(() =>
    api.DELETE("/api/consultations/{id}", { params: ifUnchanged(booking) }),
  );
}

function ifUnchanged({ id, version }: ConsultationRef) {
  return { path: { id }, header: { "If-Match": entityTag(version) } };
}

async function save(
  send: () => Promise<{ response: Response; error?: unknown }>,
): Promise<SaveResult> {
  try {
    const { response, error } = await send();
    if (response.ok) {
      const version = versionFromEntityTag(response.headers.get("ETag"));
      return { ok: true, version };
    }
    // An error body is only trusted once it parses as the API's problem shape.
    const problem = problemSchema.safeParse(error);
    const message = problem.success
      ? problem.data.error
      : "Unable to save. Please try again.";
    return { ok: false, status: response.status, message };
  } catch {
    const message = "Connection interrupted. Please try again.";
    return { ok: false, status: 0, message };
  }
}

export async function getConsultations(
  page: number,
  view: Period,
  signal: AbortSignal,
) {
  const { data } = await api.GET("/api/consultations", {
    params: { query: { page, view } },
    signal,
  });
  return consultationPageSchema.parse(data);
}
