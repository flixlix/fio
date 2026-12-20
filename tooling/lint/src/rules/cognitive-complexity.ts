import { defineRule } from "vite-plus/lint/plugins"
import type { ESTree } from "vite-plus/lint/plugins"

import { childrenOf, isFunctionLike } from "./ast.ts"

type Node = ESTree.Node

const defaultMax = 15

const nestingStructures = new Set([
  "CatchClause",
  "ConditionalExpression",
  "DoWhileStatement",
  "ForInStatement",
  "ForOfStatement",
  "ForStatement",
  "SwitchStatement",
  "WhileStatement",
])

function logicalParts(node: Node): { leaves: Node[]; operators: string[] } {
  if (node.type !== "LogicalExpression") {
    return { leaves: [node], operators: [] }
  }
  const left = logicalParts(node.left)
  const right = logicalParts(node.right)
  return {
    leaves: [...left.leaves, ...right.leaves],
    operators: [...left.operators, node.operator, ...right.operators],
  }
}

function operatorRuns(operators: readonly string[]): number {
  return operators.filter(
    (operator, index) => index === 0 || operator !== operators[index - 1]
  ).length
}

function isLabelledJump(node: Node): boolean {
  return (
    (node.type === "BreakStatement" || node.type === "ContinueStatement") &&
    node.label !== null
  )
}

class ComplexityCounter {
  public score = 0

  public visitAll(nodes: readonly Node[], nesting: number): void {
    for (const node of nodes) {
      this.visit(node, nesting)
    }
  }

  public visit(node: Node, nesting: number): void {
    if (node.type === "IfStatement") {
      this.score += 1 + nesting
      this.visitIf(node, nesting)
    } else if (nestingStructures.has(node.type)) {
      this.score += 1 + nesting
      this.visitAll(childrenOf(node), nesting + 1)
    } else if (node.type === "LogicalExpression") {
      const { leaves, operators } = logicalParts(node)
      this.score += operatorRuns(operators)
      this.visitAll(leaves, nesting)
    } else if (isLabelledJump(node)) {
      this.score += 1
    } else {
      this.visitAll(
        childrenOf(node),
        isFunctionLike(node) ? nesting + 1 : nesting
      )
    }
  }

  public visitIf(node: ESTree.IfStatement, nesting: number): void {
    this.visit(node.test, nesting)
    this.visit(node.consequent, nesting + 1)
    const { alternate } = node
    if (alternate === null) {
      return
    }
    this.score += 1
    if (alternate.type === "IfStatement") {
      this.visitIf(alternate, nesting)
    } else {
      this.visit(alternate, nesting + 1)
    }
  }
}

export function cognitiveComplexity(root: Node): number {
  const counter = new ComplexityCounter()
  counter.visitAll(childrenOf(root), 0)
  return counter.score
}

function insideFunction(node: Node): boolean {
  for (let current = node.parent; current; current = current.parent) {
    if (isFunctionLike(current)) {
      return true
    }
  }
  return false
}

function maxFrom(options: unknown): number {
  if (typeof options === "object" && options !== null && "max" in options) {
    return typeof options.max === "number" ? options.max : defaultMax
  }
  return defaultMax
}

export const cognitiveComplexityRule = defineRule({
  create(context) {
    const max = maxFrom(context.options[0])
    function check(node: Node): void {
      if (insideFunction(node)) {
        return
      }
      const score = cognitiveComplexity(node)
      if (score > max) {
        context.report({
          data: { max: String(max), score: String(score) },
          messageId: "tooComplex",
          node,
        })
      }
    }
    return {
      ArrowFunctionExpression: check,
      FunctionDeclaration: check,
      FunctionExpression: check,
    }
  },
  meta: {
    messages: {
      tooComplex:
        "Cognitive complexity is {{score}} (max {{max}}). Split it into smaller named functions, return early instead of nesting, and give complex conditions a name.",
    },
    schema: [
      {
        additionalProperties: false,
        properties: { max: { minimum: 0, type: "integer" } },
        type: "object",
      },
    ],
    type: "suggestion",
  },
})
