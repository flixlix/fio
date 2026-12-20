import { defineRule } from "vite-plus/lint/plugins"
import type { ESTree } from "vite-plus/lint/plugins"

import { findClassProblems, isOverlayComponent } from "./class-tokens.ts"
import type { ClassProblem } from "./class-tokens.ts"

const classFunctions = new Set(["cn", "cva", "clsx", "cx"])

type Node = ESTree.Node

const isNode = (value: unknown): value is Node =>
  typeof value === "object" &&
  value !== null &&
  "type" in value &&
  typeof value.type === "string"

const childrenOf = (node: Node): Node[] => {
  const children: Node[] = []
  for (const [key, value] of Object.entries(node)) {
    if (key === "parent") continue
    const items: unknown[] = Array.isArray(value) ? value : [value]
    for (const item of items) {
      if (isNode(item)) children.push(item)
    }
  }
  return children
}

const stringsIn = (node: Node, found: { node: Node; text: string }[] = []) => {
  if (node.type === "Literal" && typeof node.value === "string") {
    found.push({ node, text: node.value })
  } else if (node.type === "TemplateElement") {
    found.push({ node, text: node.value.cooked ?? node.value.raw })
  } else if (node.type === "JSXText") {
    return found
  } else {
    for (const child of childrenOf(node)) stringsIn(child, found)
  }
  return found
}

const elementName = (name: ESTree.JSXElementName): string => {
  if (name.type === "JSXIdentifier") return name.name
  if (name.type === "JSXMemberExpression") return name.property.name
  return name.name.name
}

const insideClassName = (node: Node) => {
  for (let current = node.parent; current; current = current.parent) {
    if (
      current.type === "JSXAttribute" &&
      current.name.type === "JSXIdentifier" &&
      current.name.name === "className"
    ) {
      return true
    }
  }
  return false
}

export const tailwindTokens = defineRule({
  meta: {
    type: "problem",
    messages: {
      darkVariant:
        "Don't override colours with dark:. Use semantic tokens (bg-background, text-muted-foreground, border-border, bg-primary ...) that already switch with the theme, or add a variant to the component in packages/ui.",
      spaceBetween:
        "Don't use space-x-* or space-y-*. Use flex or grid with gap-* instead.",
      sizePair: "Width and height are the same. Use size-* instead of w-* h-*.",
      rawColor:
        "Raw colour in a class. Use a semantic token from packages/ui/src/styles/globals.css (bg-primary, text-destructive, bg-chart-1 ...), or add one there.",
      overlayZIndex:
        "Don't set z-index on overlay components. Dialog, Drawer, Popover, Select and friends already stack correctly.",
    },
  },
  create(context) {
    const check = (node: Node, overlay: boolean) => {
      for (const found of stringsIn(node)) {
        for (const problem of findClassProblems(found.text, { overlay })) {
          context.report({
            node: found.node,
            messageId: problem satisfies ClassProblem,
          })
        }
      }
    }
    return {
      JSXAttribute(node) {
        if (node.name.type !== "JSXIdentifier") return
        if (node.name.name !== "className" || !node.value) return
        const opening = node.parent
        const overlay =
          opening.type === "JSXOpeningElement" &&
          isOverlayComponent(elementName(opening.name))
        check(node.value, overlay)
      },
      CallExpression(node) {
        if (node.callee.type !== "Identifier") return
        if (!classFunctions.has(node.callee.name)) return
        if (insideClassName(node)) return
        for (const argument of node.arguments) check(argument, false)
      },
    }
  },
})
