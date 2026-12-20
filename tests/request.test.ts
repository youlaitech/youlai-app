import { beforeEach, expect, it, vi } from "vitest";
import request, { setUnauthorizedHandler } from "@/utils/request";

const httpRequest = vi.fn();
const navigateTo = vi.fn((options: { complete?: () => void }) => options.complete?.());
const unauthorizedHandler = vi.fn();

vi.mock("@/utils/auth", () => ({
  getAccessToken: vi.fn(() => "token"),
  clearTokens: vi.fn(),
  getAuthSessionRevision: vi.fn(() => 0),
}));
vi.mock("@/utils/storage", () => ({ Storage: { remove: vi.fn() } }));
vi.mock("@/constants", () => ({ USER_INFO_KEY: "userInfo" }));

beforeEach(() => {
  vi.clearAllMocks();
  httpRequest.mockImplementation((options) => {
    options.success({ statusCode: 401, data: { code: "A0230", msg: "登录已失效" } });
  });
  vi.stubGlobal("uni", { request: httpRequest, navigateTo });
  vi.stubGlobal("getCurrentPages", () => [{ route: "pages/login/index" }]);
  setUnauthorizedHandler(unauthorizedHandler);
});

it("匿名接口 401 不清理会话", async () => {
  await expect(
    request({ url: "/api/v1/analytics/visits/summary", method: "GET", anonymous: true }),
  ).rejects.toMatchObject({ statusCode: 401 });

  expect(httpRequest).toHaveBeenCalledWith(expect.objectContaining({ header: {} }));
  expect(unauthorizedHandler).not.toHaveBeenCalled();
  expect(navigateTo).not.toHaveBeenCalled();
});

it("已在登录页时 401 不重复跳转", async () => {
  await expect(request({ url: "/api/v1/auth/logout", method: "DELETE" })).rejects.toMatchObject({
    statusCode: 401,
  });

  expect(unauthorizedHandler).toHaveBeenCalledOnce();
  expect(navigateTo).not.toHaveBeenCalled();
});

it("非登录页 401 跳转登录页", async () => {
  vi.stubGlobal("getCurrentPages", () => [{ route: "pages/index/index" }]);

  await expect(request({ url: "/api/v1/auth/logout", method: "DELETE" })).rejects.toMatchObject({
    statusCode: 401,
  });

  expect(navigateTo).toHaveBeenCalledWith(expect.objectContaining({ url: "/pages/login/index" }));
});
