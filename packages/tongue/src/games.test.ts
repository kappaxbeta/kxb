import { describe, expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'

/**
 * Two mistakes in a game's German that nothing else would catch. A sentence
 * that is missing altogether is a type error already.
 */
const PACKAGES = join(import.meta.dir, '../..')
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return files(path)
    return /\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name) ? [path] : []
  })
const games = readdirSync(PACKAGES).filter((name) => name !== 'tongue' && existsSync(join(PACKAGES, name, 'src/german.ts')))

const slots = (sentence: string) => [...new Set(sentence.match(/\{\w+\}/g) ?? [])].sort()

/** Every `t(...)` that runs when its file is read, before anybody has said which language it is. */
function tooEarly(path: string): string[] {
  const text = readFileSync(path, 'utf8')
  if (!/import \{[^}]*\bt\b[^}]*\} from '[^']*german'/.test(text)) return []
  const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const found: string[] = []
  const look = (node: ts.Node): void => {
    if (ts.isFunctionLike(node)) return
    if (ts.isCallExpression(node) && /^t(\.any)?$/.test(node.expression.getText())) {
      found.push(`${path.slice(PACKAGES.length + 1)}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1}`)
    }
    ts.forEachChild(node, look)
  }
  look(file)
  return found
}

describe.each(games)('%s in German', (name) => {
  test('has the same slots as the English', async () => {
    const { GERMAN } = (await import(join(PACKAGES, name, 'src/german.ts'))) as { GERMAN: Record<string, string> }
    expect(Object.entries(GERMAN).filter(([english, german]) => !german.trim() || slots(english).join() !== slots(german).join())).toEqual([])
  })
  test('is asked for while the game runs, not when its files are read', () => {
    expect(files(join(PACKAGES, name, 'src')).flatMap(tooEarly)).toEqual([])
  })
})
