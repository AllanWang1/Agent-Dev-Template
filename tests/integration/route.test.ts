import { expect, it } from "vitest";
import { GET } from "@/app/api/estimate/route";

it("returns a JSON estimate", async () => {
  const response = GET(new Request("http://localhost/api/estimate?minutes=51"));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ blocks: 3 });
});
it.each(["", "?minutes=4e1", "?minutes=481"])(
  "rejects invalid requests %s",
  (query) => {
    expect(
      GET(new Request("http://localhost/api/estimate" + query)).status,
    ).toBe(400);
  },
);
