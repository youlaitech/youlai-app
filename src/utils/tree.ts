/**
 * 级联选择器可能返回字符串或数字 ID
 * 未匹配到选项时由页面决定回显内容
 */
export function getOptionPath(options: OptionType[], value: string | number): string {
  for (const option of options) {
    if (String(option.value) === String(value)) return option.label;
    if (option.children?.length) {
      const path = getOptionPath(option.children, value);
      if (path) return [option.label, path].join("/");
    }
  }
  return "";
}

/**
 * 递归转换树节点，保留原有父子关系
 *
 * @param node 节点转换函数，叶子节点的 children 为空数组
 */
export function toTree<TSource, TNode>(
  items: TSource[],
  getChildren: (item: TSource) => TSource[] | undefined,
  node: (item: TSource, children: TNode[]) => TNode,
): TNode[] {
  return items.map((item) => node(item, toTree(getChildren(item) ?? [], getChildren, node)));
}
