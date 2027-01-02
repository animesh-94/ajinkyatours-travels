import { DateScheduleAdminClient } from "@/components/admin/date-schedule-admin-client";
import { getAdminDateScheduleData } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";

export default async function AdminSchedulePage() {
  const data = await getAdminDateScheduleData();

  return (
    <DateScheduleAdminClient
      todayDateKey={data.todayDateKey}
      trips={data.trips}
      passengers={data.passengers}
      channelStatus={data.channelStatus}
    />
  );
}
