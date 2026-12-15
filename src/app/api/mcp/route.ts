import type { NextRequest } from "next/server";
import {
  getMumbaiPackageBySlug,
  MUMBAI_YATRA_PACKAGES,
} from "@/config/mumbai-packages";
import { OFFICIAL_MUMBAI_PICKUP_POINTS } from "@/config/pickup-points";
import { SITE_CONFIG } from "@/config/site";

export const dynamic = "force-dynamic";

const PROTOCOL_VERSION = "2025-03-26";

const SERVER_INFO = {
  name: "ajinkyatours-mcp",
  version: "1.0.0",
};

const TOOLS = [
  {
    name: "list_packages",
    description:
      "List all Mumbai pilgrimage yatra packages offered by Ajinkya Tours with published fares, schedules, and shrine circuits.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "get_package",
    description:
      "Get full 3-day itinerary, room tariffs, inclusions, exclusions, and booking URL for a specific package slug.",
    inputSchema: {
      type: "object",
      properties: {
        slug: {
          type: "string",
          description:
            "Package slug: 'ashtavinayak-jejuri-pratibalaji', 'shastrokta-ashtavinayak', or 'ashtavinayak-2-days'.",
        },
      },
      required: ["slug"],
      additionalProperties: false,
    },
  },
  {
    name: "list_pickup_points",
    description:
      "List the 24 official timed Mumbai, Thane, and Navi Mumbai bus boarding points from Borivali (4:45 AM) to Kalamboli (8:00 AM).",
    inputSchema: {
      type: "object",
      properties: {
        corridor: {
          type: "string",
          description:
            "Optional filter: 'Western Suburbs', 'Dadar & Central', 'Eastern Express & Thane', or 'Navi Mumbai'.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_business_info",
    description:
      "Get Ajinkya Tours head office address, booking helpline, 24x7 emergency contact, GSTIN, and booking/cancellation policies.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
] as const;

const RESOURCES = [
  {
    uri: "ajinkya://packages",
    name: "Mumbai Yatra Packages",
    description: "Published Ajinkya Tours 3-day Mumbai pilgrimage packages.",
    mimeType: "application/json",
  },
  {
    uri: "ajinkya://pickup-points",
    name: "24 Official Mumbai Pickup Points",
    description: "Timed boarding stops across Mumbai, Thane, and Navi Mumbai.",
    mimeType: "application/json",
  },
  {
    uri: "ajinkya://business-info",
    name: "Ajinkya Tours Business Information",
    description: "Head office, helplines, GSTIN, and booking rules.",
    mimeType: "application/json",
  },
] as const;

function buildPublicPackagesPayload() {
  return MUMBAI_YATRA_PACKAGES.map((pkg) => ({
    slug: pkg.slug,
    routeCode: pkg.routeCode,
    title: pkg.cardTitle,
    shrines: pkg.shrinesSubtitle,
    schedule: pkg.scheduleBadge,
    duration: pkg.durationLabel,
    hotelStay: pkg.hotelStaySummary,
    vehicle: pkg.vehicleLabel,
    startingPriceInr: Math.round(pkg.startingPricePaise / 100),
    url: `${SITE_CONFIG.siteUrl}/packages/${pkg.slug}`,
    tiers: pkg.tiers.map((t) => ({
      id: t.id,
      name: t.name,
      perAdultInr: Math.round(t.perAdultPaise / 100),
      ...(typeof t.thirdPersonPaise === "number"
        ? { thirdPersonInr: Math.round(t.thirdPersonPaise / 100) }
        : {}),
      ...(typeof t.child3To8Paise === "number"
        ? { child3To8Inr: Math.round(t.child3To8Paise / 100) }
        : {}),
    })),
  }));
}

function buildBusinessInfoPayload() {
  return {
    brandName: SITE_CONFIG.brandName,
    legalEntityName: SITE_CONFIG.legalEntityName,
    siteUrl: SITE_CONFIG.siteUrl,
    officeAddress: SITE_CONFIG.officeAddressEn,
    supportPhone: SITE_CONFIG.supportPhone,
    emergencyPhone: SITE_CONFIG.emergencyPhone,
    supportEmail: SITE_CONFIG.supportEmail,
    gstNumber: SITE_CONFIG.gstNumber,
    currency: SITE_CONFIG.currency,
    timezone: SITE_CONFIG.timezone,
    bookingPolicy: {
      onlineDiscountPct: SITE_CONFIG.bookingRules.universalDiscountBps / 100,
      gstPct: SITE_CONFIG.bookingRules.gstRateBps / 100,
      seatHoldMinutes: Math.round(
        SITE_CONFIG.bookingRules.holdDurationSeconds / 60,
      ),
      maxSeatsPerOnlineBooking: SITE_CONFIG.bookingRules.maxSeatsPerBooking,
      cancellationCutoffHours: SITE_CONFIG.bookingRules.cancellationCutoffHours,
    },
    links: {
      home: SITE_CONFIG.siteUrl,
      about: `${SITE_CONFIG.siteUrl}/about`,
      contact: `${SITE_CONFIG.siteUrl}/contact`,
      terms: `${SITE_CONFIG.siteUrl}/terms`,
      privacy: `${SITE_CONFIG.siteUrl}/privacy`,
      llmsTxt: `${SITE_CONFIG.siteUrl}/llms.txt`,
    },
  };
}

function jsonRpcResponse(id: string | number | null, result: unknown) {
  return Response.json(
    { jsonrpc: "2.0", id, result },
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
}

function jsonRpcError(
  id: string | number | null,
  code: number,
  message: string,
  status = 200,
) {
  return Response.json(
    { jsonrpc: "2.0", id, error: { code, message } },
    {
      status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
}

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id",
    },
  });
}

export function GET() {
  return Response.json(
    {
      serverInfo: SERVER_INFO,
      protocolVersion: PROTOCOL_VERSION,
      transport: "streamable-http",
      serverCard: `${SITE_CONFIG.siteUrl}/.well-known/mcp/server-card.json`,
      message: "Send JSON-RPC 2.0 POST requests to interact with this MCP server.",
    },
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
}

export async function POST(request: NextRequest) {
  let payload: {
    jsonrpc?: string;
    id?: string | number | null;
    method?: string;
    params?: Record<string, unknown>;
  };

  try {
    payload = await request.json();
  } catch {
    return jsonRpcError(null, -32700, "Parse error: invalid JSON", 400);
  }

  const id = payload.id ?? null;
  const method = payload.method;
  const params = payload.params ?? {};

  if (payload.jsonrpc !== "2.0" || typeof method !== "string") {
    return jsonRpcError(id, -32600, "Invalid Request", 400);
  }

  if (method === "notifications/initialized") {
    return new Response(null, {
      status: 202,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  }

  if (method === "ping") {
    return jsonRpcResponse(id, {});
  }

  if (method === "initialize") {
    return jsonRpcResponse(id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: {
        tools: { listChanged: false },
        resources: { subscribe: false, listChanged: false },
      },
      serverInfo: SERVER_INFO,
    });
  }

  if (method === "tools/list") {
    return jsonRpcResponse(id, { tools: TOOLS });
  }

  if (method === "tools/call") {
    const toolName = typeof params.name === "string" ? params.name : "";
    const args =
      params.arguments && typeof params.arguments === "object"
        ? (params.arguments as Record<string, unknown>)
        : {};

    if (toolName === "list_packages") {
      return jsonRpcResponse(id, {
        content: [
          {
            type: "text",
            text: JSON.stringify(buildPublicPackagesPayload(), null, 2),
          },
        ],
      });
    }

    if (toolName === "get_package") {
      const slug = typeof args.slug === "string" ? args.slug.trim() : "";
      const pkg = getMumbaiPackageBySlug(slug);
      if (!pkg) {
        return jsonRpcResponse(id, {
          isError: true,
          content: [
            {
              type: "text",
              text: `Unknown package slug "${slug}". Valid slugs: ${MUMBAI_YATRA_PACKAGES.map((p) => p.slug).join(", ")}`,
            },
          ],
        });
      }
      return jsonRpcResponse(id, {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                slug: pkg.slug,
                title: pkg.cardTitle,
                shrines: pkg.shrinesSubtitle,
                schedule: pkg.scheduleBadge,
                duration: pkg.durationLabel,
                vehicle: pkg.vehicleLabel,
                url: `${SITE_CONFIG.siteUrl}/packages/${pkg.slug}`,
                tiers: pkg.tiers.map((t) => ({
                  id: t.id,
                  name: t.name,
                  perAdultInr: Math.round(t.perAdultPaise / 100),
                  ...(typeof t.thirdPersonPaise === "number"
                    ? { thirdPersonInr: Math.round(t.thirdPersonPaise / 100) }
                    : {}),
                  ...(typeof t.child3To8Paise === "number"
                    ? { child3To8Inr: Math.round(t.child3To8Paise / 100) }
                    : {}),
                  staySummary: t.staySummary,
                })),
                itinerary: pkg.itinerary,
                inclusions: pkg.inclusions,
                exclusions: pkg.exclusions,
              },
              null,
              2,
            ),
          },
        ],
      });
    }

    if (toolName === "list_pickup_points") {
      const corridor =
        typeof args.corridor === "string" ? args.corridor.trim().toLowerCase() : "";
      const stops = corridor
        ? OFFICIAL_MUMBAI_PICKUP_POINTS.filter(
            (p) => p.corridor.toLowerCase() === corridor,
          )
        : OFFICIAL_MUMBAI_PICKUP_POINTS;
      return jsonRpcResponse(id, {
        content: [
          {
            type: "text",
            text: JSON.stringify(stops, null, 2),
          },
        ],
      });
    }

    if (toolName === "get_business_info") {
      return jsonRpcResponse(id, {
        content: [
          {
            type: "text",
            text: JSON.stringify(buildBusinessInfoPayload(), null, 2),
          },
        ],
      });
    }

    return jsonRpcError(id, -32602, `Unknown tool: ${toolName}`);
  }

  if (method === "resources/list") {
    return jsonRpcResponse(id, { resources: RESOURCES });
  }

  if (method === "resources/read") {
    const uri = typeof params.uri === "string" ? params.uri : "";
    if (uri === "ajinkya://packages") {
      return jsonRpcResponse(id, {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(buildPublicPackagesPayload(), null, 2),
          },
        ],
      });
    }
    if (uri === "ajinkya://pickup-points") {
      return jsonRpcResponse(id, {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(OFFICIAL_MUMBAI_PICKUP_POINTS, null, 2),
          },
        ],
      });
    }
    if (uri === "ajinkya://business-info") {
      return jsonRpcResponse(id, {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(buildBusinessInfoPayload(), null, 2),
          },
        ],
      });
    }
    return jsonRpcError(id, -32602, `Unknown resource URI: ${uri}`);
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`);
}
