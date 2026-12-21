import { CircleRepository } from "../CircleRepository";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

jest.mock("@/lib/supabase/client", () => ({ getSupabaseBrowserClient: jest.fn() }));
jest.mock("@/lib/apiClient", () => ({ apiFetch: jest.fn() }));

const row = { id: "circle-1", name: "Friends", circle_members: [] };
const order = jest.fn();
const query = { select: jest.fn(), is: jest.fn(), order };

beforeEach(() => {
  jest.clearAllMocks();
  order.mockReset();
  query.select.mockReturnValue(query);
  query.is.mockReturnValue(query);
  jest.mocked(getSupabaseBrowserClient).mockReturnValue({
    from: jest.fn().mockReturnValue(query),
  } as unknown as ReturnType<typeof getSupabaseBrowserClient>);
});

test("preserves Darren settings when the migration is present", async () => {
  order.mockResolvedValueOnce({ data: [{ ...row, darren_enabled: true }], error: null });
  expect(await new CircleRepository().list()).toEqual([
    expect.objectContaining({ id: row.id, darrenEnabled: true }),
  ]);
  expect(order).toHaveBeenCalledTimes(1);
});

test.each([
  ["42703", "column circles.darren_enabled does not exist"],
  ["PGRST204", "Could not find the 'darren_enabled' column of 'circles' in the schema cache"],
])("loads Circles with Darren off for missing column error %s", async (code, message) => {
  order.mockResolvedValueOnce({ data: null, error: { code, message } });
  order.mockResolvedValueOnce({ data: [row], error: null });
  expect(await new CircleRepository().list()).toEqual([
    expect.objectContaining({ id: row.id, darrenEnabled: false }),
  ]);
  expect(query.select.mock.calls[1][0]).not.toContain("darren_enabled");
  expect(query.is).toHaveBeenNthCalledWith(2, "deleted_at", null);
});

test.each([
  ["42501", "permission denied for table circles"],
  ["42703", "column circles.chat_epoch does not exist"],
])("does not hide unrelated database errors: %s", async (code, message) => {
  order.mockResolvedValueOnce({ data: null, error: { code, message } });
  await expect(new CircleRepository().list()).rejects.toThrow(message);
  expect(order).toHaveBeenCalledTimes(1);
});

test("surfaces errors from the compatibility query", async () => {
  order.mockResolvedValueOnce({ data: null, error: { code: "42703", message: "column circles.darren_enabled does not exist" } });
  order.mockResolvedValueOnce({ data: null, error: { code: "42501", message: "permission denied" } });
  await expect(new CircleRepository().list()).rejects.toThrow("permission denied");
});
