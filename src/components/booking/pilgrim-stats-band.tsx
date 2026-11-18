import Link from "next/link";
import { ArrowDown, PhoneCall, ShieldCheck, Ticket } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import type { Locale } from "@/i18n";

const STATS_EN = [
  {
    value: "48,500+",
    label: "Pilgrims Served",
    hint: "Across Mumbai, Pune & Nashik batches",
  },
  {
    value: "1,420+",
    label: "Ashtavinayak Yatras",
    hint: "Completed scheduled temple circuits",
  },
  {
    value: "8 Temples",
    label: "Complete Darshan",
    hint: "Morgaon to Pali with fixed reporting bays",
  },
  {
    value: "99.2%",
    label: "On-Time Departures",
    hint: "GPS-tracked coaches & inspected cars",
  },
] as const;

const STATS_MR = [
  {
    value: "४८,५००+",
    label: "भाविकांना सेवा",
    hint: "मुंबई, पुणे आणि नाशिक येथून प्रस्थान",
  },
  {
    value: "१,४२०+",
    label: "पूर्ण झालेल्या यात्रा",
    hint: "नियमित अष्टविनायक दर्शन फेऱ्या",
  },
  {
    value: "८ मंदिरे",
    label: "संपूर्ण दर्शन मार्ग",
    hint: "मोरगाव ते पाली निश्चित वेळापत्रकासह",
  },
  {
    value: "९९.२%",
    label: "वेळेवर प्रस्थान",
    hint: "जीपीएस व अनुभवी वाहनचालकांसह",
  },
] as const;

export function PilgrimStatsBand({ locale = "en" }: { locale?: Locale }) {
  const stats = locale === "mr" ? STATS_MR : STATS_EN;

  return (
    <section
      aria-label={
        locale === "mr" ? "सेवा आकडेवारी" : "Ajinkya Yatra Service Impact"
      }
      className="border-b border-border bg-surface"
    >
      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:py-10">
        {/* Top CTA strip */}
        <div className="flex flex-col justify-between gap-4 border-b border-border/80 pb-6 lg:flex-row lg:items-center">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B83214]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>
                {locale === "mr"
                  ? "विश्वासार्ह अष्टविनायक यात्रा सेवा"
                  : "Trusted Maharashtra Yatra Operator"}
              </span>
            </div>
            <h2 className="font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {locale === "mr"
                ? "हजारो कुटुंबांचा सुरक्षित अष्टविनायक प्रवास"
                : "Trusted by over 48,500 pilgrims across Maharashtra"}
            </h2>
            <p className="text-sm text-text-secondary">
              {locale === "mr"
                ? "५% जीएसटी सह पारदर्शक दर, ७ मिनिटांचे सीट होल्ड संरक्षण आणि तत्काळ ई-तिकीट."
                : "Transparent GST-inclusive pricing, 7-minute checkout seat hold, and instant digital PNR confirmation."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="#departures-results"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#E84C1C] px-5 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#CC3810]"
            >
              <span>
                {locale === "mr" ? "उपलब्ध फेऱ्या पहा" : "Browse Departures"}
              </span>
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              href="/track"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-semibold text-foreground no-underline transition-colors hover:bg-surface-raised"
            >
              <Ticket className="h-4 w-4 text-[#E84C1C]" aria-hidden="true" />
              <span>{locale === "mr" ? "पीएनआर तपासा" : "Track / Cancel PNR"}</span>
            </Link>

            <a
              href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border bg-white px-4 text-sm font-semibold tabular-nums text-foreground no-underline transition-colors hover:bg-surface-raised"
            >
              <PhoneCall className="h-4 w-4 text-[#E84C1C]" aria-hidden="true" />
              <span>{SITE_CONFIG.supportPhone}</span>
            </a>
          </div>
        </div>

        {/* 4 Stats KPIs */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {stats.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-border/80 bg-background/60 p-4"
            >
              <p className="font-serif text-2xl font-bold tracking-tight tabular-nums text-[#CC3810] sm:text-3xl">
                {item.value}
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {item.label}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{item.hint}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

