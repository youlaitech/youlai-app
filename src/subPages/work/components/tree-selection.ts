export interface TreeOption {
  value: string;
  label: string;
  disabled?: boolean;
  children?: TreeOption[];
}

export function getTreeKeys(nodes: TreeOption[]): string[] {
  const keys: string[] = [];
  function visit(items: TreeOption[]) {
    for (const item of items) {
      keys.push(item.value);
      if (item.children) visit(item.children);
    }
  }
  visit(nodes);
  return keys;
}

/**
 * 只统计一次整棵树，折叠的分支也参与半选判断
 */
export function getHalfCheckedKeys(nodes: TreeOption[], checked: Set<string>) {
  const partial = new Set<string>();
  function visit(node: TreeOption) {
    const children = node.children;
    if (!children?.length) return;
    children.forEach(visit);
    const count = children.filter((child) => checked.has(child.value)).length;
    if (
      (count > 0 && count < children.length) ||
      children.some((child) => partial.has(child.value))
    ) {
      partial.add(node.value);
    }
  }
  nodes.forEach(visit);
  return partial;
}

/**
 * 从叶子向根回写，祖先判断时能看到子节点本次更新后的状态
 */
export function toggleTreeCheck(
  nodes: TreeOption[],
  key: string,
  checked: Set<string>,
  strict = false,
) {
  const next = new Set(checked);
  const select = !checked.has(key);
  function toggle(node: TreeOption): boolean {
    if (node.value === key) {
      if (node.disabled) return false;
      for (const value of strict ? [key] : getTreeKeys([node])) {
        if (select) next.add(value);
        else next.delete(value);
      }
      return true;
    }
    if (!node.children?.some(toggle)) return false;
    if (!strict) {
      if (node.children.every((child) => next.has(child.value))) next.add(node.value);
      else next.delete(node.value);
    }
    return true;
  }
  nodes.some(toggle);
  return next;
}
