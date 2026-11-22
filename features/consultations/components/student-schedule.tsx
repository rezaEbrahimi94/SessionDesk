"use client";

import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { useState } from "react";
import { Notice } from "@/components/notice";
import { getConsultations } from "../client/consultation-api";
import type { ConsultationPage } from "../contracts";
import type { Period } from "../list-query";
import { BookingForm } from "./booking-form";
import { ConsultationList } from "./consultation-list";

type Props = { initial: ConsultationPage; view: Period; page: number };

// The server keys this boundary by student so sessions never share a cache.
export function StudentSchedule(props: Props) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Schedule {...props} />
    </QueryClientProvider>
  );
}
function Schedule({ initial, page, view }: Props) {
  const { data, isError, refetch } = useQuery({
    queryKey: ["consultations", view, page],
    queryFn: ({ signal }) => getConsultations(page, view, signal),
    initialData: initial,
    staleTime: 15000,
    retry: 1,
  });
  return (
    <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-10">
      <div className="grid gap-3">
        {isError && (
          <Notice tone="error">
            Your schedule may be out of date.{" "}
            <button className="underline" onClick={() => void refetch()}>
              Retry
            </button>
          </Notice>
        )}
        <ConsultationList {...data} page={page} view={view} />
      </div>
      <BookingForm showUpcomingLink={view === "history" || page > 1} />
    </div>
  );
}
