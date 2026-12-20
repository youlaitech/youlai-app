/**
 * 原色用于装饰，文字和实心按钮按底色适配
 * 入参 #RGB 由主题选择器展开为 #RRGGBB
 */
export function createPalette(hex: string, dark: boolean) {
  const color = Number.parseInt(hex.slice(1), 16);
  const rgb = [color >> 16, (color >> 8) & 255, color & 255];
  const mix = (target: number, amount: number) =>
    rgb.map((channel) => Math.round(channel + (target - channel) * amount));
  const toHex = (channels: number[]) =>
    "#" + channels.map((channel) => channel.toString(16).padStart(2, "0")).join("");
  // 以相对亮度约束白字按钮及深浅卡片上的强调文字
  function readable(onDark: boolean) {
    for (let step = 0; step < 10; step++) {
      const channels = mix(onDark ? 255 : 0, step / 10);
      const [r, g, b] = channels.map((channel) => {
        const c = channel / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (onDark ? luminance >= 0.39 : luminance <= 0.16) return toHex(channels);
    }
    return onDark ? "#ffffff" : "#000000";
  }
  const button = readable(false);
  return { primary: dark ? readable(true) : button, button, rgb: rgb.join(", ") };
}
