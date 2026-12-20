import type { MenuItem, MenuType } from "@/api/menu";
import { toTree } from "@/utils/tree";
import type { TreeOption } from "../components/tree-selection";

export const MENU_TYPES = {
  C: { label: "目录", tag: "warning", icon: "folder" },
  M: { label: "菜单", tag: "success", icon: "menu" },
  E: { label: "外链", tag: "primary", icon: "link" },
  B: { label: "按钮", tag: "danger", icon: "tag" },
} as const satisfies Record<MenuType, { label: string; tag: string; icon: string }>;

export interface MenuTreeOption extends TreeOption {
  id: string;
  type?: MenuType;
  icon?: string;
  visible?: number;
  children?: MenuTreeOption[];
}

/**
 * 菜单管理与角色授权共用同一份显示名称及节点 ID
 */
export function toMenuTree(menus: MenuItem[]): MenuTreeOption[] {
  return toTree(
    menus,
    (menu) => menu.children,
    ({ id, name, type, icon, visible }, children) => ({
      id: String(id),
      value: String(id),
      label: name ?? "",
      type,
      icon,
      visible,
      children,
    }),
  );
}
