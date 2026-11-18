import { NotificationsAdminClient } from "@/components/admin/notifications-admin-client";
import { getAdminNotificationsData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  const data = await getAdminNotificationsData();

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Alerts, Outbox & Service Notices
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Broadcast pickup or delay alerts to passengers, manage service
          banners, and dispatch pending notifications.
        </p>
      </div>

      <NotificationsAdminClient
        initialAnnouncement={data.announcementText}
        upcomingTrips={data.upcomingTrips}
        outbox={data.outbox}
      />
    </div>
  );
}

