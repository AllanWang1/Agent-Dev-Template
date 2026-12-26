import { estimate } from "@/features/estimate";
import { insertPlan, recentPlans } from "@/server/repositories/plans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function storageError(error: unknown) {
  console.error("Plan storage failed", error);
  return Response.json({ error: "Plan storage unavailable." }, { status: 500 });
}
export function GET() {
  try {
    return Response.json(recentPlans(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return storageError(error);
  }
}
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const minutes =
    body && typeof body === "object" && "minutes" in body ? body.minutes : null;
  const blocks = estimate(minutes);
  if (typeof minutes !== "number" || blocks === null)
    return Response.json(
      { error: "Expected 1 to 480 whole minutes." },
      { status: 400 },
    );
  try {
    return Response.json(insertPlan(minutes, blocks), { status: 201 });
  } catch (error) {
    return storageError(error);
  }
}
