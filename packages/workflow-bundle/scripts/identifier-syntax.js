"use strict";

const path = require("node:path");
const { suggest } = require("./identifier-language");

function syntax(file) {
  const name = path.basename(file).toLowerCase();
  if (/^\.env(?:\.|$)/.test(name) || name.endsWith(".env")) return "env";
  if (/\.[cm]?[jt]sx?$/.test(name)) return "js";
  if (/\.jsonc?$/.test(name)) return "json";
  if (/\.(ya?ml|toml|ini|properties)$/.test(name)) return "config";
  if (name.endsWith(".sql")) return "sql";
  if (name.endsWith(".py")) return "python";
}

// Read only bindings, declared keys and environment lookups. References to
// legacy properties, comments and arbitrary string literals are not declarations.
function javascript(source, file, emit, json) {
  const parser = require("./third-party/babel-parser.cjs");
  const plugins = ["decorators-legacy"];
  if (/\.[cm]?tsx?$/i.test(file)) plugins.push("typescript");
  if (/\.(?:jsx?|tsx)$/i.test(file)) plugins.push("jsx");
  const ast = json ? parser.parseExpression(source) : parser.parse(source, {
    sourceType: "unambiguous", plugins, allowReturnOutsideFunction: true,
  });
  const key = node => {
    if (node?.type === "Identifier") emit(node.name, node.loc.start.line, node.loc.start.column + 1);
    else if (node?.type === "StringLiteral") emit(node.value, node.loc.start.line, node.loc.start.column + 1);
    else if (node?.type === "PrivateName") key(node.id);
  };
  function binding(node) {
    switch (node?.type) {
      case "RestElement": return binding(node.argument);
      case "AssignmentPattern": return binding(node.left);
      case "TSParameterProperty": return binding(node.parameter);
      case "ObjectPattern":
        for (const p of node.properties) binding(p.type === "RestElement" ? p : p.value);
        return;
      case "ArrayPattern": return node.elements.forEach(binding);
      case "Identifier": return key(node);
    }
  }
  const stack = [[ast, null]];
  while (stack.length) {
    const [node, parent] = stack.pop();
    if (!["VariableDeclarator","PrivateName"].includes(node.type) && node.id?.type === "Identifier") key(node.id);
    if (node.type === "VariableDeclarator") binding(node.id);
    if (node.type === "CatchClause") binding(node.param);
    if (node.type.startsWith("Import")) key(node.local);
    if (Array.isArray(node.params)) node.params.forEach(binding);
    if (Array.isArray(node.parameters)) node.parameters.forEach(binding);
    if (node.key && parent?.type !== "ObjectPattern" && (!node.computed || node.key.type === "StringLiteral"))
      key(node.key);
    if (node.type === "MemberExpression" || node.type === "OptionalMemberExpression") {
      const obj = node.object;
      if (obj?.property?.name === "env" &&
          (obj.object?.name === "process" || obj.object?.type === "MetaProperty")) key(node.property);
    }
    for (const [field, child] of Object.entries(node)) {
      if (field === "loc" || field.endsWith("Comments") || field === "comments") continue;
      if (Array.isArray(child)) {
        for (const item of child) if (item?.type) stack.push([item, node]);
      } else if (child?.type) stack.push([child, node]);
    }
  }
}

function config(source, emit, env) {
  let quote, blockIndent;
  const lines = source.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const s = lines[i];
    if (quote) {
      if (s.includes(quote)) quote = null;
      continue;
    }
    if (blockIndent !== undefined) {
      if (!s.trim() || s.search(/\S/) > blockIndent) continue;
      blockIndent = undefined;
    }
    const match = env ? /^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=\s*/.exec(s)
      : /^\s*(?:-\s+)?["']?([A-Za-z_][\w.-]*)["']?\s*[:=]\s*/.exec(s);
    if (!match) continue;
    emit(match[1], i + 1);
    const value = s.slice(match[0].length);
    if (!env && /^[>|][+-]?\s*(?:#.*)?$/.test(value)) blockIndent = s.search(/\S/);
    const opening = /^("""|'''|"|')/.exec(value)?.[1];
    if (opening && !value.slice(opening.length).includes(opening)) quote = opening;
  }
}

function sql(source, emit) {
  // Keep quoted DDL identifiers and ignore comments, literals and expressions.
  const tokens = [];
  let line = 1;
  const pattern = /--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"|\x60[^\x60]*\x60|\[[^\]]*\]|[a-zA-Z_]\w*|[(),.;]|\n/g;
  for (const [text] of source.matchAll(pattern)) {
    if (!/^(?:--|\/\*|'|\n)/.test(text))
      tokens.push({ name: text.replace(/^["\x60\[]|["\x60\]]$/g, ""), line });
    line += text.split("\n").length - 1;
  }
  const word = i => tokens[i]?.name.toUpperCase();
  const add = i => { if (tokens[i]) emit(tokens[i].name, tokens[i].line); };
  for (let i = 0; i < tokens.length; i++) {
    if (word(i) === "ADD" && word(i+1) === "COLUMN") add(i+2);
    if (word(i) === "RENAME" && word(i+1) === "COLUMN" && word(i+3) === "TO") add(i+4);
    if (word(i) !== "CREATE") continue;
    let j = i+1;
    if (["UNIQUE","TEMP","TEMPORARY"].includes(word(j))) j++;
    const kind = word(j++);
    if (!["TABLE","INDEX","VIEW","FUNCTION","PROCEDURE","SCHEMA","DATABASE"].includes(kind)) continue;
    if (word(j) === "IF") j += word(j+1) === "NOT" ? 3 : 2;
    while (word(j+1) === ".") j += 2;
    add(j);
    if (kind !== "TABLE" || word(j+1) !== "(") continue;
    let depth = 1;
    for (let k = j+2; k < tokens.length && depth; k++) {
      if (depth === 1 && (k === j+2 || word(k-1) === ",")) add(k);
      if (word(k) === "(") depth++;
      if (word(k) === ")") depth--;
    }
  }
}

function python(source, emit) {
  const clean = source.replace(/"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#[^\n]*/g,
    s => s.replace(/[^\n]/g, " "));
  clean.split("\n").forEach((s, i) => {
    const decl = /^\s*(?:async\s+)?(def|class)\s+(\w+)/.exec(s);
    if (decl) {
      emit(decl[2], i+1);
      if (decl[1] === "def") for (const p of s.matchAll(/[(,]\s*\*{0,2}(\w+)/g)) emit(p[1], i+1);
    } else {
      const name = /^\s*(?:self\.)?(\w+)\s*(?:=([^=]|$)|:)/.exec(s);
      if (name) emit(name[1], i+1);
    }
  });
}

function inspect(file, source) {
  const findings = [];
  function emit(identifier, line, column = 1) {
    if (!/^[A-Za-z_$][\w.$-]*$/.test(identifier)) return;
    const suggestion = suggest(identifier);
    if (suggestion) findings.push({file, line, column, identifier, suggestion});
  }
  const kind = syntax(file);
  if (kind === "js" || kind === "json") javascript(source, file, emit, kind === "json");
  if (kind === "env" || kind === "config") config(source, emit, kind === "env");
  if (kind === "sql") sql(source, emit);
  if (kind === "python") python(source, emit);
  return findings.sort((a,b) => a.line - b.line || a.column - b.column);
}

module.exports = { syntax, inspect };
