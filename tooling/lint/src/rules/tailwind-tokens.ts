import { defineRule } from "vite-plus/lint/plugins"
import type { ESTree } from "vite-plus/lint/plugins"

import { childrenOf } from "./ast.ts"
import { findClassProblems, isOverlayComponent } from "./class-tokens.ts"

type Node = ESTree.Node

type ClassString = { node: Node; text: string }

const classFunctions = new Set(["clsx", "cn", "cva", "cx"])

function stringsIn(node: Node): ClassString[] {
  if (node.type === "Literal") {
    return typeof node.value === "string" ? [{ node, text: node.value }] : []
  }
  if (node.type === "TemplateElement") {
    return [{ node, text: node.value.cooked ?? node.value.raw }]
  }
  if (node.type === "JSXText") {
    return []
  }
  return childrenOf(node).flatMap((child) => stringsIn(child))
}

function elementName(name: ESTree.JSXElementName): string {
  if (name.type === "JSXIdentifier") {
    return name.name
  }
  if (name.type === "JSXMemberExpression") {
    return name.property.name
  }
  return name.name.name
}

function isClassNameAttribute(node: Node): node is ESTree.JSXAttribute {
  return (
    node.type === "JSXAttribute" &&
    node.name.type === "JSXIdentifier" &&
    node.name.name === "className"
  )
}

function insideClassName(node: Node): boolean {
  for (let current = node.parent; current; current = current.parent) {
    if (isClassNameAttribute(current)) {
      return true
    }
  }
  return false
}

function isClassFunctionCall(node: ESTree.CallExpression): boolean {
  return (
    node.callee.type === "Identifier" &&
    classFunctions.has(node.callee.name) &&
    !insideClassName(node)
  )
}

export const tailwindTokens = defineRule({
  create(context) {
    function check(node: Node, overlay: boolean): void {
      for (const found of stringsIn(node)) {
        for (const messageId of findClassProblems(found.text, { overlay })) {
          context.report({ messageId, node: found.node })
        }
      }
    }
    return {
      CallExpression(node): void {
        if (isClassFunctionCall(node)) {
          for (const argument of node.arguments) {
            check(argument, false)
          }
        }
      },
      JSXAttribute(node): void {
        if (!isClassNameAttribute(node) || node.value === null) {
          return
        }
        const opening = node.parent
        const overlay =
          opening.type === "JSXOpeningElement" &&
          isOverlayComponent(elementName(opening.name))
        check(node.value, overlay)
      },
    }
  },
  meta: {
    messages: {
      darkVariant:
        "Don't override colours with dark:. Use semantic tokens (bg-background, text-muted-foreground, border-border, bg-primary ...) that already switch with the theme, or add a variant to the component in packages/ui.",
      overlayZIndex:
        "Don't set z-index on overlay components. Dialog, Drawer, Popover, Select and friends already stack correctly.",
      rawColor:
        "Raw colour in a class. Use a semantic token from packages/ui/src/styles/globals.css (bg-primary, text-destructive, bg-chart-1 ...), or add one there.",
      sizePair: "Width and height are the same. Use size-* instead of w-* h-*.",
      spaceBetween:
        "Don't use space-x-* or space-y-*. Use flex or grid with gap-* instead.",
    },
    type: "problem",
  },
})
