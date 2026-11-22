import { period, pageNumber } from "@/features/consultations/list-query";
import { bookConsultation } from "@/features/consultations/server/book-consultation";
import {
  bookResponse,
  readBooking,
} from "@/features/consultations/server/consultation-http";
import { studentRequest } from "@/features/consultations/server/student-request";

export function GET(request: Request) {
  return studentRequest(request, async ({ studentId, consultations }) => {
    const params = new URL(request.url).searchParams;
    const page = pageNumber(params.get("page"));
    const view = params.has("view") ? period(params.get("view")) : undefined;
    return Response.json(
      await consultations.findPage(page, {
        studentId,
        ...(view && { period: view }),
      }),
    );
  });
}

export function POST(request: Request) {
  return studentRequest(request, async ({ studentId, consultations }) => {
    const booking = await readBooking(request);
    const outcome = await bookConsultation(consultations, studentId, booking);
    return bookResponse(outcome);
  });
}
