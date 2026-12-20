import { expect, it } from "vitest";
import { createPalette } from "@/utils/theme";

it("极浅色在亮色界面保留装饰色，白字按钮使用加深的底色", () => {
  const palette = createPalette("#ffffff", false);
  expect(palette.rgb).toBe("255, 255, 255");
  expect(palette.button).not.toBe("#ffffff");
  expect(palette.primary).toBe(palette.button);
});
it("深色界面提亮强调文字，按钮底色保持稳定", () => {
  const light = createPalette("#305DDD", false);
  const dark = createPalette("#305DDD", true);
  expect(dark.primary).not.toBe(light.primary);
  expect(dark.button).toBe(light.button);
});
