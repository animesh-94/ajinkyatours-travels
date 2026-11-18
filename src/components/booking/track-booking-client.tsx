"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  cancelGuestBookingAction,
  trackBookingAction,
} from "@/actions/booking";
import { useLocale } from "@/components/layout/locale-provider";
import { Drawer } from "@/components/shared/drawer";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import type { BookingTicketView } from "@/lib/booking/queries";
import { formatMessage } from "@/i18n";
import {
  trackBookingInputSchema,
  type TrackBookingInput,
} from "@/lib/validation/booking";
import { TicketConfirmation } from "./ticket-confirmation";

export function TrackBookingClient() {
  const { messages } = useLocale();
  const [ticket, setTicket] = React.useState<BookingTicketView | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [cancelDrawerOpen, setCancelDrawerOpen] = React.useState(false);
  const [cancelReason, setCancelReason] = React.useState("");
  const [isPending, startTransition] = React.useTransition();

  const form = useForm<TrackBookingInput>({
    resolver: zodResolver(trackBookingInputSchema),
    defaultValues: { pnr: "", phone: "" },
  });

  function onSubmit(values: TrackBookingInput) {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await trackBookingAction(values);
      if (!res.ok) {
        setTicket(null);
        setErrorMsg(res.message);
        return;
      }
      setTicket(res.ticket);
    });
  }

  function handleConfirmCancel() {
    if (!ticket) return;
    setErrorMsg(null);
    startTransition(async () => {
      const res = await cancelGuestBookingAction({
        pnr: ticket.pnr,
        phone: ticket.customerPhone,
        reason: cancelReason,
      });
      setCancelDrawerOpen(false);
      if (!res.ok) {
        setErrorMsg(res.message);
        return;
      }
      const refreshed = await trackBookingAction({
        pnr: ticket.pnr,
        phone: ticket.customerPhone,
      });
      if (refreshed.ok) {
        setTicket(refreshed.ticket);
      }
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-4 rounded-md border border-border bg-surface p-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            {messages.track.title}
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            {messages.track.subtitle}
          </p>
        </div>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="grid gap-3 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-5">
            <label className="mb-1 block text-sm font-semibold text-text-secondary">
              PNR
            </label>
            <Input
              {...form.register("pnr")}
              placeholder={messages.track.pnrPlaceholder}
              className="uppercase tabular-nums"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="mb-1 block text-sm font-semibold text-text-secondary">
              {messages.checkout.phone}
            </label>
            <Input
              {...form.register("phone")}
              placeholder={messages.track.phonePlaceholder}
              className="tabular-nums"
            />
          </div>

          <div className="sm:col-span-3">
            <Button type="submit" disabled={isPending} className="w-full">
              {messages.track.lookupButton}
            </Button>
          </div>
        </form>

        {form.formState.errors.pnr ? (
          <p className="text-sm text-danger">
            {form.formState.errors.pnr.message}
          </p>
        ) : null}
        {form.formState.errors.phone ? (
          <p className="text-sm text-danger">
            {form.formState.errors.phone.message}
          </p>
        ) : null}
      </div>

      {errorMsg ? (
        <ErrorState title="Booking Lookup" description={errorMsg} />
      ) : null}

      {ticket ? (
        <div className="space-y-4">
          <TicketConfirmation ticket={ticket} />

          {ticket.canSelfCancel ? (
            <div className="flex justify-end">
              <Button
                variant="destructive"
                onClick={() => setCancelDrawerOpen(true)}
              >
                {messages.ticket.cancelBooking}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      <Drawer
        open={cancelDrawerOpen}
        onClose={() => setCancelDrawerOpen(false)}
        title={messages.ticket.cancelConfirmTitle}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setCancelDrawerOpen(false)}
            >
              Keep booking
            </Button>
            <Button
              variant="destructive"
              disabled={isPending}
              onClick={handleConfirmCancel}
            >
              {messages.ticket.confirmCancelButton}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-base text-text-secondary">
            {formatMessage(messages.ticket.cancelConfirmBody, {
              pnr: ticket?.pnr ?? "",
            })}
          </p>
          <div>
            <label className="mb-1 block text-sm font-semibold text-text-secondary">
              Reason (optional)
            </label>
            <Input
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Schedule change"
            />
          </div>
        </div>
      </Drawer>
    </div>
  );
}
