import { readJson } from "../../../lib/http/body.ts";
import { problem, Refusal } from "../../../lib/http/problem.ts";
import { unreachable } from "../../../lib/unreachable.ts";
import {
  bookingSchema,
  changeSchema,
  consultationIdSchema,
  type ConsultationRef,
  type Consultation,
} from "../contracts.ts";
import { entityTag, versionFromEntityTag } from "../version.ts";
import type { BookOutcome } from "./book-consultation.ts";
import type {
  CancelOutcome,
  ChangeOutcome,
} from "./consultation-repository.ts";

// The HTTP side of the booking API. The readers turn a request into validated
// input or refuse it. The responses turn each outcome into a status, a body
// and an ETag.

export function readBooking(request: Request) {
  return readJson(
    request,
    bookingSchema,
    "Enter both names, a reason and a valid date and time.",
  );
}

export function readChange(request: Request) {
  return readJson(
    request,
    changeSchema,
    "Supply a new time or a completion status.",
  );
}

/** A change or cancellation names one booking and the version last read. */
export function readConsultationRef(
  request: Request,
  pathId: string,
): ConsultationRef {
  const id = consultationIdSchema.safeParse(pathId);
  if (!id.success) throw new Refusal(404, "Consultation not found.");
  const tag = request.headers.get("If-Match");
  if (tag === null)
    throw new Refusal(428, "Include the booking version in If-Match.");
  const version = versionFromEntityTag(tag);
  if (version === null)
    throw new Refusal(
      400,
      "Use one quoted booking version from your last read.",
    );
  return { id: id.data, version };
}

export function bookResponse(outcome: BookOutcome) {
  switch (outcome.kind) {
    case "booked":
      return consultationResponse(201, outcome.consultation);
    case "already_booked":
      return consultationResponse(200, outcome.consultation);
    case "request_id_spent":
      return problem(409, "This booking reference has already been used.");
    case "request_id_reused":
      return problem(
        409,
        "This booking reference was already used for different details.",
      );
    case "rejected":
      return problem(400, "Check the details and choose a future time.");
    default:
      return unreachable(outcome);
  }
}

export function changeResponse(outcome: ChangeOutcome) {
  switch (outcome.kind) {
    case "changed":
      return new Response(null, {
        status: 204,
        headers: { ETag: entityTag(outcome.version) },
      });
    case "not_found":
      return notFound();
    case "changed_since_read":
      return changedSinceRead();
    case "time_not_in_future":
      return problem(400, "Choose a future time.");
    default:
      return unreachable(outcome);
  }
}

export function cancelResponse(outcome: CancelOutcome) {
  switch (outcome.kind) {
    case "cancelled":
      // Nothing remains to describe, so a cancellation carries no entity tag.
      return new Response(null, { status: 204 });
    case "not_found":
      return notFound();
    case "changed_since_read":
      return changedSinceRead();
    default:
      return unreachable(outcome);
  }
}

function consultationResponse(status: 200 | 201, consultation: Consultation) {
  return Response.json(consultation, {
    status,
    headers: { ETag: entityTag(consultation.version) },
  });
}

const notFound = () => problem(404, "Consultation not found.");

const changedSinceRead = () =>
  problem(
    412,
    "This consultation changed since you opened it. Reload the booking and review the latest details.",
  );
