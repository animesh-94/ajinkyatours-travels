import { notFound } from "next/navigation";
import { UiCheckClient } from "./ui-check-client";

export const dynamic = "force-dynamic";

export default function DevUiCheckPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <UiCheckClient />;
}

