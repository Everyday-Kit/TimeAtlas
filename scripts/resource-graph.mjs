import assert from "node:assert/strict";
import ts from "typescript";

// Only structural references emitted by this Vite configuration are edges.
// Vite preload tables are checked separately as URLs, never used as roots.
function dependencies(file, source, version) {
  const tree = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS,
  );
  assert.equal(tree.parseDiagnostics.length, 0, file);
  const edges = [],
    workers = new Map(),
    launches = [];
  function edge(node, lazy = false) {
    assert(node && ts.isStringLiteral(node), "Unresolved import in " + file);
    edges.push([node.text, lazy]);
  }
  function visit(node) {
    if (
      ts.isImportDeclaration(node) ||
      (ts.isExportDeclaration(node) && node.moduleSpecifier)
    )
      edge(node.moduleSpecifier);
    if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword
    )
      edge(node.arguments[0], true);
    if (ts.isNewExpression(node)) {
      const [url, base] = node.arguments ?? [];
      const ctor = node.expression.getText(tree);
      if (ctor === "URL" && base?.getText(tree) === "import.meta.url") {
        assert(url && ts.isStringLiteral(url), "Unresolved URL in " + file);
        if (/\.js$/.test(url.text)) {
          // Vite emits const id = "" + new URL(...).href, then new Worker(id + suffix).
          const binding = ts.findAncestor(node, ts.isVariableDeclaration);
          assert(binding && ts.isIdentifier(binding.name), file);
          workers.set(binding.name.text, url.text);
        } else edge(url);
      }
      if (ctor === "Worker") {
        assert(
          url &&
            ts.isBinaryExpression(url) &&
            url.operatorToken.kind === ts.SyntaxKind.PlusToken &&
            ts.isStringLiteral(url.right) &&
            url.right.text === "?v=" + version,
          "Worker version in " + file,
        );
        launches.push(url.left.getText(tree));
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  for (const id of launches) {
    assert(workers.has(id), "Unresolved worker in " + file);
    edges.push([workers.get(id) + "?v=" + version, true]);
  }
  for (const id of workers.keys())
    assert(launches.includes(id), "Unused worker in " + file);
  return edges;
}

export function verifyGraph(html, files, read, version) {
  const base = "https://example.test/TimeAtlas/";
  const assets = new Set(
    files.filter((f) => /^assets\/.*\.(?:js|css)$/.test(f)),
  );
  const graph = new Map(),
    eager = new Set();
  const pending = [];
  function resolve(from, ref) {
    const url = new URL(ref, base + from);
    const path = url.pathname.slice(new URL(base).pathname.length);
    assert(
      assets.has(path) && url.href === base + path + "?v=" + version,
      from + " -> " + ref,
    );
    return path;
  }
  for (const [, ref] of html.matchAll(
    /<(?:script|link)\b[^>]*(?:href|src)="([^"]+\.(?:js|css)(?:\?[^"]*)?)"/g,
  ))
    if (ref.startsWith("./assets/")) pending.push([resolve("", ref), true]);
  // An initially lazy visit can be promoted once if another static path exists.
  while (pending.length) {
    const [file, startup] = pending.pop();
    if (graph.has(file) && (!startup || eager.has(file))) continue;
    if (startup) eager.add(file);
    if (!graph.has(file))
      graph.set(
        file,
        file.endsWith(".js") ? dependencies(file, read(file), version) : [],
      );
    for (const [ref, lazy] of graph.get(file))
      pending.push([resolve(file, ref), startup && !lazy]);
  }
  for (const file of assets) {
    assert(graph.has(file), "Orphan " + file);
    if (/^assets\/(card-back|backup)-/.test(file))
      assert(!eager.has(file), "Eager " + file);
  }
}
