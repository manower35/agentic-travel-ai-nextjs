import { z } from "zod";

export const FlightSearchInputSchema = z.object({
  origin: z.string().length(3).transform((v) => v.toUpperCase()),
  destination: z.string().length(3).transform((v) => v.toUpperCase()),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  maxPriceUsd: z.number().positive().optional(),
  cabin: z.enum(["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS"]).default("ECONOMY"),
});

export const HotelSearchInputSchema = z.object({
  cityCode: z.string().length(3).transform((v) => v.toUpperCase()),
  nights: z.number().int().min(1).max(30).default(3),
  maxNightlyUsd: z.number().positive().optional(),
});

export type FlightSearchInput = z.infer<typeof FlightSearchInputSchema>;
export type HotelSearchInput = z.infer<typeof HotelSearchInputSchema>;

export interface FlightRecord {
  id: string;
  origin: string;
  destination: string;
  airline: string;
  flightNumber: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  stops: number;
  cabin: "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS";
  priceUsd: number;
}

export interface HotelRecord {
  id: string;
  cityCode: string;
  name: string;
  neighborhood: string;
  rating: number;
  nightlyUsd: number;
  highlights: string[];
}

export const AIRPORTS: Record<string, { city: string; country: string; timezone: string }> = {
  JFK: { city: "New York", country: "USA", timezone: "America/New_York" },
  LHR: { city: "London", country: "UK", timezone: "Europe/London" },
  CDG: { city: "Paris", country: "France", timezone: "Europe/Paris" },
  NRT: { city: "Tokyo", country: "Japan", timezone: "Asia/Tokyo" },
  HND: { city: "Tokyo", country: "Japan", timezone: "Asia/Tokyo" },
  KIX: { city: "Osaka", country: "Japan", timezone: "Asia/Tokyo" },
  FCO: { city: "Rome", country: "Italy", timezone: "Europe/Rome" },
  DEL: { city: "New Delhi", country: "India", timezone: "Asia/Kolkata" },
  BOM: { city: "Mumbai", country: "India", timezone: "Asia/Kolkata" },
  SIN: { city: "Singapore", country: "Singapore", timezone: "Asia/Singapore" },
  DXB: { city: "Dubai", country: "UAE", timezone: "Asia/Dubai" },
};

export const MOCK_FLIGHTS: FlightRecord[] = [
  {
    id: "fl-nrt-01",
    origin: "DEL",
    destination: "NRT",
    airline: "Japan Airlines",
    flightNumber: "JL740",
    departureTime: "07:15",
    arrivalTime: "18:35",
    duration: "7h 50m",
    stops: 0,
    cabin: "ECONOMY",
    priceUsd: 640,
  },
  {
    id: "fl-nrt-02",
    origin: "JFK",
    destination: "NRT",
    airline: "ANA",
    flightNumber: "NH109",
    departureTime: "11:45",
    arrivalTime: "15:25+1",
    duration: "14h 40m",
    stops: 0,
    cabin: "ECONOMY",
    priceUsd: 890,
  },
  {
    id: "fl-nrt-03",
    origin: "LHR",
    destination: "NRT",
    airline: "British Airways",
    flightNumber: "BA007",
    departureTime: "09:20",
    arrivalTime: "07:15+1",
    duration: "13h 55m",
    stops: 0,
    cabin: "ECONOMY",
    priceUsd: 780,
  },
  {
    id: "fl-cdg-01",
    origin: "JFK",
    destination: "CDG",
    airline: "Air France",
    flightNumber: "AF007",
    departureTime: "19:30",
    arrivalTime: "08:45+1",
    duration: "7h 15m",
    stops: 0,
    cabin: "ECONOMY",
    priceUsd: 560,
  },
  {
    id: "fl-cdg-02",
    origin: "DEL",
    destination: "CDG",
    airline: "Air India",
    flightNumber: "AI143",
    departureTime: "13:15",
    arrivalTime: "18:55",
    duration: "9h 10m",
    stops: 0,
    cabin: "ECONOMY",
    priceUsd: 520,
  },
  {
    id: "fl-fco-01",
    origin: "LHR",
    destination: "FCO",
    airline: "ITA Airways",
    flightNumber: "AZ203",
    departureTime: "08:05",
    arrivalTime: "11:45",
    duration: "2h 40m",
    stops: 0,
    cabin: "ECONOMY",
    priceUsd: 165,
  },
];

export const MOCK_HOTELS: HotelRecord[] = [
  {
    id: "ht-tyo-01",
    cityCode: "NRT",
    name: "Shinjuku Blossom Terrace",
    neighborhood: "Shinjuku",
    rating: 4.7,
    nightlyUsd: 185,
    highlights: ["Near JR Station", "Rooftop garden", "Breakfast included"],
  },
  {
    id: "ht-tyo-02",
    cityCode: "NRT",
    name: "Asakusa River Machiya",
    neighborhood: "Asakusa",
    rating: 4.5,
    nightlyUsd: 120,
    highlights: ["Walk to Senso-ji", "Quiet lane", "Traditional tatami rooms"],
  },
  {
    id: "ht-par-01",
    cityCode: "CDG",
    name: "Hôtel Le Marais Courtyard",
    neighborhood: "Le Marais",
    rating: 4.8,
    nightlyUsd: 210,
    highlights: ["Historic courtyard", "Metro line 1 access", "Artisan bakery nearby"],
  },
  {
    id: "ht-rom-01",
    cityCode: "FCO",
    name: "Trastevere Sunlit Suites",
    neighborhood: "Trastevere",
    rating: 4.6,
    nightlyUsd: 160,
    highlights: ["Walking distance to Colosseum tram", "Terrace café", "Airport shuttle"],
  },
];

export function queryFlights(input: FlightSearchInput): FlightRecord[] {
  const exact = MOCK_FLIGHTS.filter(
    (f) =>
      f.origin === input.origin &&
      f.destination === input.destination &&
      (input.maxPriceUsd === undefined || f.priceUsd <= input.maxPriceUsd)
  );
  if (exact.length > 0) return exact;

  // Fallback synthetic offer for arbitrary IATA routes so demos always stay responsive
  const hash = (input.origin + input.destination)
    .split("")
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const basePrice = 240 + (hash % 580);
  const adjustedPrice =
    input.cabin === "BUSINESS"
      ? basePrice * 3
      : input.cabin === "PREMIUM_ECONOMY"
        ? Math.round(basePrice * 1.6)
        : basePrice;

  const synthetic: FlightRecord = {
    id: `fl-syn-${input.origin.toLowerCase()}-${input.destination.toLowerCase()}`,
    origin: input.origin,
    destination: input.destination,
    airline: "SkyBridge Partner",
    flightNumber: `SB${100 + (hash % 899)}`,
    departureTime: "10:15",
    arrivalTime: "17:40",
    duration: `${3 + (hash % 9)}h ${15 + (hash % 40)}m`,
    stops: hash % 2,
    cabin: input.cabin,
    priceUsd: adjustedPrice,
  };

  if (input.maxPriceUsd !== undefined && synthetic.priceUsd > input.maxPriceUsd) {
    return [];
  }
  return [synthetic];
}

export function queryHotels(input: HotelSearchInput): Array<HotelRecord & { totalUsd: number }> {
  const matches = MOCK_HOTELS.filter(
    (h) =>
      h.cityCode === input.cityCode &&
      (input.maxNightlyUsd === undefined || h.nightlyUsd <= input.maxNightlyUsd)
  );
  return matches.map((h) => ({ ...h, totalUsd: h.nightlyUsd * input.nights }));
}
