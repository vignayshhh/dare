/** @jest-environment node */
import { POST } from "../route";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { publishChallengeFanout } from "@/app/api/_lib/socialMutations";

jest.mock("server-only", () => ({}));
jest.mock("@/app/api/_lib/withSecurity", () => ({
  withSecurity: (_options: unknown, handler: (request: Request, context: { uid: string; circleId: string }) => Promise<Response>) =>
    (request: Request) => handler(request, { uid: "subject", circleId: "circle" }),
}));
jest.mock("@/lib/supabase/admin", () => ({ getSupabaseAdminClient: jest.fn() }));
jest.mock("@/app/api/_lib/socialMutations", () => ({ publishChallengeFanout: jest.fn() }));

const id = "11111111-1111-4111-8111-111111111111";
const request = (accept: boolean) => new Request("http://localhost/api/circles/darren/respond", {
  method: "POST", body: JSON.stringify({ id, accept }),
});

let target: { id: string } | null;
let result: Record<string, unknown>;
const rpc = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  target = { id };
  result = { id, circle_id: "circle", category: "dare", status: "accepted", activity_id: "dare",
    proposer_id: "proposer", subject_id: "subject", responded_at: new Date().toISOString() };
  rpc.mockImplementation(() => Promise.resolve({ data: result, error: null }));
  (getSupabaseAdminClient as jest.Mock).mockReturnValue({
    from: () => ({ select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: () => Promise.resolve({ data: target, error: null }) }) }) }) }),
    rpc,
  });
  (publishChallengeFanout as jest.Mock).mockResolvedValue(undefined);
});

test("does not respond to a suggestion outside the selected Circle", async () => {
  target = null;
  expect((await POST(request(true))).status).toBe(404);
  expect(rpc).not.toHaveBeenCalled();
});

test("accepted Dare invalidates the existing feed cache", async () => {
  expect((await POST(request(true))).status).toBe(200);
  expect(publishChallengeFanout).toHaveBeenCalledWith(expect.objectContaining({
    kind: "dare", sourceId: "dare", actorId: "proposer", participantIds: ["subject"],
  }));
});

test("declined suggestion does not publish a Dare", async () => {
  result = { ...result, status: "declined", activity_id: null };
  expect((await POST(request(false))).status).toBe(200);
  expect(publishChallengeFanout).not.toHaveBeenCalled();
});
