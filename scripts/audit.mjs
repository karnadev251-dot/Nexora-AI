// Static checks that need no dependencies beyond Node (syntax check needs typescript).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const code = walk("src").filter((f) => /\.tsx?$/.test(f));
const sql = walk("supabase/migrations").sort().map((f) => readFileSync(f, "utf8")).join("\n");
const problems = [];

const tables = [...sql.matchAll(/create table public\.(\w+)/g)].map((m) => m[1]);
for (const t of tables) if (!sql.includes(`alter table public.${t} enable row level security`)) problems.push(`no RLS: ${t}`);
for (const m of sql.matchAll(/create function public\.(\w+)[\s\S]*?as\s*\$\$/g))
  if (m[0].includes("security definer") && !m[0].includes("set search_path")) problems.push(`definer without search_path: ${m[1]}`);

for (const f of code) {
  const s = readFileSync(f, "utf8");
  if (s.startsWith('"use client"') && /@\/lib\/(env|supabase\/server|ai\/provider)|SERVICE_ROLE|OPENAI_API_KEY/.test(s)) problems.push(`server code in client file: ${f}`);
  if (/NEXT_PUBLIC_\w*(SECRET|SERVICE|OPENAI)/.test(s)) problems.push(`secret exposed: ${f}`);
  if (/dangerouslySetInnerHTML|sk-[A-Za-z0-9_-]{20}/.test(s)) problems.push(`review: ${f}`);
  for (const m of s.matchAll(/from "@\/([^"]+)"/g))
    if (![".ts", ".tsx"].some((e) => { try { return statSync(`src/${m[1]}${e}`); } catch { return false; } })) problems.push(`missing import ${m[1]} in ${f}`);
}

try {
  const ts = createRequire(import.meta.url)("typescript");
  for (const f of code) {
    const r = ts.transpileModule(readFileSync(f, "utf8"), { fileName: f, reportDiagnostics: true, compilerOptions: { jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });
    for (const d of r.diagnostics ?? []) problems.push(`syntax ${f}: ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`);
  }
} catch (e) {
  problems.push(`syntax check did not run: ${e.code ?? e.message}`);
}

console.log(`${code.length} source files, ${tables.length} tables checked`);
console.log(problems.join("\n") || "No problems found");
process.exitCode = problems.length ? 1 : 0;
