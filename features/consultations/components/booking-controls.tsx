"use client";

import { ChevronRight } from "lucide-react";
import { useRef, useState, type SubmitEvent } from "react";
import { Notice } from "@/components/notice";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  cancelConsultation,
  changeConsultation,
  type SaveResult,
} from "../client/consultation-api";
import { useConsultationMutation } from "../client/use-consultation-mutation";
import type { ConsultationRef, Consultation, Version } from "../contracts";
import { readSchedule } from "../schedule-time";
import { DateTimeField } from "./date-time-field";

export function BookingControls({
  consultation,
}: {
  consultation: Consultation;
}) {
  const { id, version, completed, scheduled_at } = consultation;
  const { save, reload, error, pending, outOfDate } = useConsultationMutation();
  // An open editor or confirmation keeps the version the student was looking
  // at when they opened it, even if the list refreshes underneath.
  const [rescheduleVersion, setRescheduleVersion] = useState<Version | null>(
    null,
  );
  const [cancelVersion, setCancelVersion] = useState<Version | null>(null);
  const [timeError, setTimeError] = useState("");
  const [notice, setNotice] = useState("");
  const reschedulePanel = useRef<HTMLDetailsElement>(null);

  // When this card's own save moves the booking to a new version, nothing
  // else changed in between, so controls still open on the old version
  // follow it. A change made anywhere else still conflicts.
  function saveAt(
    from: Version,
    send: (booking: ConsultationRef) => Promise<SaveResult>,
    afterSave?: () => void,
  ) {
    save(
      () => send({ id, version: from }),
      (saved) => {
        const follow = (open: Version | null) =>
          saved !== null && open === from ? saved : open;
        setRescheduleVersion(follow);
        setCancelVersion(follow);
        afterSave?.();
      },
    );
  }

  function toggleCompleted() {
    saveAt(version, (booking) =>
      changeConsultation(booking, { completed: !completed }),
    );
  }

  function reschedule(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rescheduleVersion) return;
    setNotice("");
    const schedule = readSchedule(new FormData(event.currentTarget));
    if ("error" in schedule) {
      setTimeError(schedule.error);
      return;
    }
    setTimeError("");
    saveAt(
      rescheduleVersion,
      (booking) =>
        changeConsultation(booking, { scheduled_at: schedule.instant }),
      () => {
        closeReschedulePanel();
        setNotice("Consultation rescheduled.");
      },
    );
  }

  /** Closes the editor and returns focus to the button that opened it. */
  function closeReschedulePanel() {
    const panel = reschedulePanel.current;
    if (!panel) return;
    panel.open = false;
    panel.querySelector("summary")?.focus();
  }

  function cancel() {
    if (cancelVersion) saveAt(cancelVersion, cancelConsultation);
  }

  function reloadLatest() {
    setRescheduleVersion(null);
    setCancelVersion(null);
    setNotice("");
    setTimeError("");
    reload();
  }

  if (outOfDate) return <OutOfDate message={error} onReload={reloadLatest} />;

  const failure = error || timeError;
  return (
    <fieldset
      disabled={pending}
      aria-label="Manage consultation"
      className="flex min-w-0 flex-wrap items-start gap-2 border-t pt-4"
    >
      <Button type="button" variant="outline" onClick={toggleCompleted}>
        {completed ? "Mark incomplete" : "Mark complete"}
      </Button>
      <details
        ref={reschedulePanel}
        className="group open:w-full"
        onToggle={(event) => {
          setRescheduleVersion(event.currentTarget.open ? version : null);
          if (event.currentTarget.open) setNotice("");
        }}
      >
        <summary
          data-slot="button"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "cursor-pointer list-none [&::-webkit-details-marker]:hidden",
          )}
        >
          <ChevronRight aria-hidden="true" className="group-open:rotate-90" />
          Reschedule
        </summary>
        {rescheduleVersion && (
          <form
            onSubmit={reschedule}
            className="mt-2 grid gap-4 rounded-lg bg-muted p-4"
          >
            <DateTimeField currentBooking={scheduled_at} />
            <Button type="submit" className="justify-self-start">
              Save new time
            </Button>
          </form>
        )}
      </details>
      {cancelVersion ? (
        <CancelConfirmation
          onConfirm={cancel}
          onKeep={() => {
            setCancelVersion(null);
          }}
        />
      ) : (
        <Button
          type="button"
          variant="ghost"
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => {
            setCancelVersion(version);
          }}
        >
          Cancel consultation
        </Button>
      )}
      {notice && !failure && (
        <Notice tone="success" className="w-full">
          {notice}
        </Notice>
      )}
      {failure && (
        <Notice tone="error" className="w-full">
          {failure}
        </Notice>
      )}
    </fieldset>
  );
}

function CancelConfirmation({
  onConfirm,
  onKeep,
}: {
  onConfirm: () => void;
  onKeep: () => void;
}) {
  return (
    <div className="grid w-full gap-3 rounded-lg bg-muted p-4">
      <p>Cancel this consultation?</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="destructive" onClick={onConfirm}>
          Confirm cancellation
        </Button>
        <Button type="button" variant="outline" onClick={onKeep}>
          Keep booking
        </Button>
      </div>
    </div>
  );
}

/** Shown when the booking was changed or cancelled somewhere else. */
function OutOfDate({
  message,
  onReload,
}: {
  message: string;
  onReload: () => void;
}) {
  return (
    <div className="grid justify-items-start gap-3 border-t pt-4">
      <Notice tone="error">{message}</Notice>
      <Button type="button" variant="outline" onClick={onReload}>
        Reload latest bookings
      </Button>
    </div>
  );
}
