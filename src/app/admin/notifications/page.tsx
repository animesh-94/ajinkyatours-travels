import { NotificationsAdminClient } from "@/components/admin/notifications-admin-client";
import { getAdminNotificationsData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  const data = await getAdminNotificationsData();

  return (
    <NotificationsAdminClient
      initialAnnouncement={data.announcementText}
      channelStatus={data.channelStatus}
      upcomingTrips={data.upcomingTrips}
      outbox={data.outbox}
    />
  );
}
