import type { ESTree } from "vite-plus/lint/plugins"

type Node = ESTree.Node

export function isNode(value: unknown): value is Node {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    typeof value.type === "string"
  )
}

export function childrenOf(node: Node): Node[] {
  const children: Node[] = []
  for (const [key, value] of Object.entries(node)) {
    if (key !== "parent") {
      const items: readonly unknown[] = Array.isArray(value) ? value : [value]
      children.push(...items.filter((item) => isNode(item)))
    }
  }
  return children
}

export function isFunctionLike(node: Node): boolean {
  return (
    node.type === "ArrowFunctionExpression" ||
    node.type === "FunctionDeclaration" ||
    node.type === "FunctionExpression"
  )
}
