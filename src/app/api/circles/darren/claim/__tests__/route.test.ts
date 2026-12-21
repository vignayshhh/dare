/** @jest-environment node */
import { POST } from "../route";
import { processMessage } from "@/services/intelligence";
import { getPrivilegedSupabaseClient, getSupabaseAdminClient } from "@/lib/supabase/admin";

jest.mock("server-only", () => ({}));
jest.mock("@/app/api/_lib/withSecurity", () => ({
  withSecurity: (_options: unknown, handler: (request: Request, context: { uid: string; circleId: string }) => Promise<Response>) =>
    (request: Request) => handler(request, { uid: "member-1", circleId: "circle-1" }),
}));
jest.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdminClient: jest.fn(), getPrivilegedSupabaseClient: jest.fn(),
}));
jest.mock("@/services/intelligence", () => ({ processMessage: jest.fn() }));

const messageId = "11111111-1111-4111-8111-111111111111";
const subjectId = "22222222-2222-4222-8222-222222222222";
const authorId = "33333333-3333-4333-8333-333333333333";
const source = { id: messageId, seq: 10, circle_id: "circle-1", author_id: authorId,
  author_name: "Arun", body: "I'll buy biryani", created_at: new Date().toISOString(),
  reply_to_id: null, interaction_kind: null };

function request() {
  return new Request("http://localhost/api/circles/darren/claim", {
    method: "POST", body: JSON.stringify({ messageId, subjectId, category: "promise" }),
  });
}

function query(value: unknown) {
  const result = { data: value, error: null };
  const q: any = { select: () => q, eq: () => q, lt: () => q, order: () => q,
    limit: () => Promise.resolve({ data: [], error: null }), single: () => Promise.resolve(result),
    maybeSingle: () => Promise.resolve(result), then: (resolve: (value: unknown) => void) => resolve(result) };
  return q;
}

let circle = { id: "circle-1", darren_enabled: true };
let preference = { analyze_messages: true, muted_categories: [] };
let chatSource = source;
let rpcResult: { data: unknown; error: unknown };

beforeEach(() => {
  circle = { id: "circle-1", darren_enabled: true };
  preference = { analyze_messages: true, muted_categories: [] };
  chatSource = { ...source, created_at: new Date().toISOString() };
  rpcResult = { data: { id: "pending-1", status: "awaiting_confirmation" }, error: null };
  (getSupabaseAdminClient as jest.Mock).mockReturnValue({
    from: (table: string) => query(table === "circles" ? circle :
      table === "circle_chat_messages" ? chatSource :
      table === "darren_preferences" ? preference :
      table === "circle_members" ? [{ user_id: subjectId, profiles: { display_name: "Bala" } }] : null),
    rpc: jest.fn().mockResolvedValue({ data: [{ user_id: authorId, analyze_messages: true }], error: null }),
  });
  (getPrivilegedSupabaseClient as jest.Mock).mockReturnValue({ rpc: jest.fn(() => Promise.resolve(rpcResult)) });
  (processMessage as jest.Mock).mockReturnValue({ category: "promise", subjectId, title: "Biryani treat", description: source.body });
});

test("rejects a disabled Circle before reading the source message", async () => {
  circle.darren_enabled = false;
  expect((await POST(request())).status).toBe(403);
  expect(processMessage).not.toHaveBeenCalled();
});

test("does not analyze an author without personal consent", async () => {
  preference.analyze_messages = false;
  expect((await POST(request())).status).toBe(403);
  expect(processMessage).not.toHaveBeenCalled();
});

test("rejects a stale source message", async () => {
  chatSource.created_at = new Date(Date.now() - 2 * 86_400_000).toISOString();
  expect((await POST(request())).status).toBe(404);
});

test("does not let a proposer assign an explicitly resolved subject to someone else", async () => {
  (processMessage as jest.Mock).mockReturnValue({ category: "promise", subjectId: authorId });
  expect((await POST(request())).status).toBe(400);
  expect((getPrivilegedSupabaseClient as jest.Mock)).not.toHaveBeenCalled();
});

test("does not let a proposer assign an unresolved Promise or Deal to an arbitrary member", async () => {
  (processMessage as jest.Mock).mockReturnValue({ category: "promise", subjectId: null });
  expect((await POST(request())).status).toBe(400);
  expect((getPrivilegedSupabaseClient as jest.Mock)).not.toHaveBeenCalled();
});

test("maps the database uniqueness race to conflict", async () => {
  rpcResult = { data: null, error: { code: "23505", message: "duplicate key" } };
  expect((await POST(request())).status).toBe(409);
});
