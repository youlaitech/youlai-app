import { expect, it } from "vitest";
import { getOptionPath } from "@/utils/tree";
import {
  getHalfCheckedKeys,
  getTreeKeys,
  toggleTreeCheck,
} from "@/subPages/work/components/tree-selection";
import { toMenuTree, MENU_TYPES } from "@/subPages/work/menu/menu-tree";

const tree = toMenuTree([
  {
    id: "1",
    name: "系统管理",
    type: "C",
    children: [
      {
        id: "2",
        name: "用户管理",
        type: "M",
        children: [
          { id: "3", name: "新增", type: "B" },
          { id: "4", name: "编辑", type: "B" },
        ],
      },
      { id: "5", name: "文档", type: "E" },
    ],
  },
]);

it("三级树勾选最后一个按钮时同步勾选菜单和目录，取消时两级均为半选", () => {
  const initial = new Set(["3", "5"]);
  const checked = toggleTreeCheck(tree, "4", initial);
  expect(checked).toEqual(new Set(getTreeKeys(tree)));
  expect(getHalfCheckedKeys(tree, checked).size).toBe(0);
  const partial = toggleTreeCheck(tree, "3", checked);
  expect(partial).toEqual(new Set(["4", "5"]));
  expect(getHalfCheckedKeys(tree, partial)).toEqual(new Set(["1", "2"]));
  expect(initial).toEqual(new Set(["3", "5"]));
});

it("普通模式联动整棵子树，严格模式仅修改当前节点", () => {
  const all = toggleTreeCheck(tree, "1", new Set());
  expect(all.size).toBe(5);
  expect(toggleTreeCheck(tree, "2", all)).toEqual(new Set(["5"]));
  expect(toggleTreeCheck(tree, "2", new Set(), true)).toEqual(new Set(["2"]));
});

it("权限树中的外链保留自身类型和名称", () => {
  const external = tree[0].children?.[1];
  expect(external).toMatchObject({ type: "E", value: "5", label: "文档" });
  expect(MENU_TYPES.E.label).toBe("外链");
});

it("级联路径兼容数字与字符串 ID，找不到时返回空字符串", () => {
  const options = [{ label: "总部", value: 1, children: [{ label: "研发", value: "2" }] }];
  expect(getOptionPath(options, 2)).toBe("总部/研发");
  expect(getOptionPath(options, "1")).toBe("总部");
  expect(getOptionPath(options, 3)).toBe("");
});
