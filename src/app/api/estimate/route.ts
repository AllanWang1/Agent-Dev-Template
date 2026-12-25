import { estimate } from "@/features/estimate";

export function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("minutes") ?? "";
  const blocks = estimate(/^\d+$/.test(raw) ? Number(raw) : null);
  return blocks === null
    ? Response.json(
        { error: "Enter a whole number from 1 to 480." },
        { status: 400 },
      )
    : Response.json({ blocks });
}
