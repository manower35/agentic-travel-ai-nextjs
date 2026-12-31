#!/usr/bin/env node
/**
 * Chapter 8: MCP STDIO Server (JSON-RPC 2.0 over stdin/stdout)
 *
 * Implements the Model Context Protocol wire lifecycle over STDIO without
 * requiring external runtime hacks:
 *   - initialize
 *   - tools/list & tools/call       (search_flights, search_hotels)
 *   - resources/list & resources/read (travel://airports, travel://policies)
 *   - prompts/list & prompts/get     (trip_briefing)
 *
 * Zero-pollution rule: ALL logs go to stderr so stdout stays strictly JSON-RPC.
 */
import * as readline from "node:readline";
import {
  AIRPORTS,
  FlightSearchInputSchema,
  HotelSearchInputSchema,
  queryFlights,
  queryHotels,
} from "./data.js";

const SERVER_INFO = {
  name: "mcp-amadeus-stdio",
  version: "1.0.0",
};

const PROTOCOL_VERSION = "2024-11-05";

interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

const TOOLS = [
  {
    name: "search_flights",
    description:
      "Search flight offers between two 3-letter IATA airport codes with optional max price and cabin class.",
    inputSchema: {
      type: "object",
      properties: {
        origin: { type: "string", description: "3-letter IATA origin code (e.g. DEL, JFK)" },
        destination: { type: "string", description: "3-letter IATA destination code (e.g. NRT, CDG)" },
        departureDate: { type: "string", description: "ISO date YYYY-MM-DD" },
        maxPriceUsd: { type: "number", description: "Optional maximum price in USD" },
        cabin: {
          type: "string",
          enum: ["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS"],
          default: "ECONOMY",
        },
      },
      required: ["origin", "destination", "departureDate"],
    },
  },
  {
    name: "search_hotels",
    description: "Search curated hotels by city IATA code and length of stay.",
    inputSchema: {
      type: "object",
      properties: {
        cityCode: { type: "string", description: "3-letter IATA city code (e.g. NRT, CDG, FCO)" },
        nights: { type: "number", default: 3 },
        maxNightlyUsd: { type: "number" },
      },
      required: ["cityCode"],
    },
  },
];

const RESOURCES = [
  {
    uri: "travel://airports",
    name: "Supported IATA Airports",
    description: "Directory of airports, cities, countries, and timezones.",
    mimeType: "application/json",
  },
  {
    uri: "travel://policies",
    name: "Booking & Cancellation Policy",
    description: "Standard travel booking approval thresholds and refund guidance.",
    mimeType: "text/plain",
  },
];

const PROMPTS = [
  {
    name: "trip_briefing",
    description: "Generates a structured planning prompt for a multi-day itinerary.",
    arguments: [
      { name: "destination", description: "Target city or country", required: true },
      { name: "days", description: "Number of days", required: true },
    ],
  },
];

function send(message: Record<string, unknown>): void {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function logErr(msg: string): void {
  process.stderr.write(`[mcp-amadeus-stdio] ${msg}\n`);
}

function handleRequest(req: JsonRpcRequest): Record<string, unknown> | null {
  const { id, method, params } = req;

  // Notifications have no id and expect no response
  if (id === undefined) {
    logErr(`Notification received: ${method}`);
    return null;
  }

  try {
    switch (method) {
      case "initialize":
        return {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: PROTOCOL_VERSION,
            capabilities: {
              tools: {},
              resources: {},
              prompts: {},
            },
            serverInfo: SERVER_INFO,
          },
        };

      case "tools/list":
        return { jsonrpc: "2.0", id, result: { tools: TOOLS } };

      case "tools/call": {
        const name = String(params?.name ?? "");
        const args = (params?.arguments ?? {}) as Record<string, unknown>;

        if (name === "search_flights") {
          const parsed = FlightSearchInputSchema.parse(args);
          const offers = queryFlights(parsed);
          return {
            jsonrpc: "2.0",
            id,
            result: {
              content: [{ type: "text", text: JSON.stringify({ offers }, null, 2) }],
            },
          };
        }

        if (name === "search_hotels") {
          const parsed = HotelSearchInputSchema.parse(args);
          const hotels = queryHotels(parsed);
          return {
            jsonrpc: "2.0",
            id,
            result: {
              content: [{ type: "text", text: JSON.stringify({ hotels }, null, 2) }],
            },
          };
        }

        return {
          jsonrpc: "2.0",
          id,
          result: {
            isError: true,
            content: [{ type: "text", text: `Unknown tool: ${name}` }],
          },
        };
      }

      case "resources/list":
        return { jsonrpc: "2.0", id, result: { resources: RESOURCES } };

      case "resources/read": {
        const uri = String(params?.uri ?? "");
        if (uri === "travel://airports") {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              contents: [
                {
                  uri,
                  mimeType: "application/json",
                  text: JSON.stringify(AIRPORTS, null, 2),
                },
              ],
            },
          };
        }
        if (uri === "travel://policies") {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              contents: [
                {
                  uri,
                  mimeType: "text/plain",
                  text: "Bookings over $700 require explicit human-in-the-loop approval before confirmation. Free cancellation within 24 hours of ticket issuance.",
                },
              ],
            },
          };
        }
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32002, message: `Resource not found: ${uri}` },
        };
      }

      case "prompts/list":
        return { jsonrpc: "2.0", id, result: { prompts: PROMPTS } };

      case "prompts/get": {
        const name = String(params?.name ?? "");
        const args = (params?.arguments ?? {}) as Record<string, string>;
        if (name === "trip_briefing") {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              description: "Structured trip briefing prompt",
              messages: [
                {
                  role: "user",
                  content: {
                    type: "text",
                    text: `Create a grounded ${args.days ?? "5"}-day travel itinerary for ${args.destination ?? "Tokyo"} with transport tips, food highlights, and budget estimates.`,
                  },
                },
              ],
            },
          };
        }
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: `Prompt not found: ${name}` },
        };
      }

      default:
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32601, message: `Method not found: ${method}` },
        };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid request payload";
    logErr(`Error handling ${method}: ${message}`);
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32602, message },
    };
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
logErr("Server started on STDIO transport");

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const request = JSON.parse(trimmed) as JsonRpcRequest;
    const response = handleRequest(request);
    if (response) send(response);
  } catch {
    send({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error" },
    });
  }
});
