import { readdirSync, readFileSync } from 'node:fs'
import { posix } from 'node:path'
import ts from 'typescript'
import { expect, it } from 'vitest'

// Статические локальные импорты и реэкспорты. Связи только через типы исчезают при сборке.
function dependencies(file: string) {
  const source = ts.createSourceFile(file, readFileSync('src/' + file, 'utf8'), ts.ScriptTarget.Latest)
  const edges = new Set<string>()
  for (const node of source.statements) {
    if (ts.isImportDeclaration(node)) {
      const clause = node.importClause
      if (clause?.isTypeOnly) continue
      const bindings = clause?.namedBindings
      if (
        !clause?.name &&
        bindings &&
        ts.isNamedImports(bindings) &&
        bindings.elements.length &&
        bindings.elements.every((e) => e.isTypeOnly)
      )
        continue
    } else if (ts.isExportDeclaration(node)) {
      if (node.isTypeOnly) continue
      const bindings = node.exportClause
      if (
        bindings &&
        ts.isNamedExports(bindings) &&
        bindings.elements.length &&
        bindings.elements.every((e) => e.isTypeOnly)
      )
        continue
    } else continue
    const path = node.moduleSpecifier
    if (!path || !ts.isStringLiteral(path) || !path.text.startsWith('.')) continue
    const target = posix.join(posix.dirname(file), path.text)
    if (!target.endsWith('.css')) edges.add(moduleName(target))
  }
  return edges
}
function moduleName(file: string) {
  return file.replace(/\.[jt]sx?$/, '').replace(/\/index$/, '')
}
it('каталоги изолированы, правила зависят только от правил и данных, статические импорты не образуют циклов', () => {
  const graph = new Map<string, Set<string>>()
  for (const name of readdirSync('src', { recursive: true, encoding: 'utf8' })) {
    const file = name.toString().replaceAll('\\', '/')
    if (/\.[jt]sx?$/.test(file) && !file.endsWith('.d.ts')) graph.set(moduleName(file), dependencies(file))
  }
  const done = new Set<string>()
  function visit(id: string, path: string[]) {
    if (done.has(id)) return
    if (path.includes(id)) throw new Error('Цикл: ' + [...path, id].join(' → '))
    for (const dep of graph.get(id) ?? []) {
      const edge = id + ' → ' + dep
      expect(graph.has(dep), edge).toBe(true)
      if (id.startsWith('content/')) expect(dep, edge).toMatch(/^content\//)
      if (id.startsWith('engine/')) expect(dep, edge).toMatch(/^(engine|content)\//)
      visit(dep, [...path, id])
    }
    done.add(id)
  }
  for (const id of graph.keys()) visit(id, [])
})
