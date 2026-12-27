#!/usr/bin/env node
import{createHash}from"node:crypto";import{readFileSync}from"node:fs";import{execFileSync}from"node:child_process";import{resolve}from"node:path";
const m=JSON.parse(readFileSync("supabase/ops/b1-b15-staging-manifest.json","utf8")),fail=x=>{console.error("NO-GO: "+x);process.exitCode=1};
const head=execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim();try{execFileSync("git",["merge-base","--is-ancestor",m.source.commit,"HEAD"])}catch{fail("pinned source commit is not ancestor of "+head)}
if(m.migrations.length!==5)fail("manifest must contain five candidate files");const seen=new Set();
for(const x of m.migrations){if(seen.has(x.version))fail("duplicate version "+x.version);seen.add(x.version);let b;try{b=readFileSync(resolve(x.path))}catch{fail("missing file "+x.path);continue}if(createHash("sha256").update(b).digest("hex")!==x.sha256)fail("SHA-256 mismatch "+x.path);if(execFileSync("git",["hash-object",x.path],{encoding:"utf8"}).trim()!==x.git_blob_sha1)fail("blob SHA mismatch "+x.path)}
if(m.candidate_set_is_exact_pending_set!==true)fail("candidate set not approved exact pending set");if(m.unresolved_disputed_versions?.length)fail("unresolved disputed versions "+m.unresolved_disputed_versions.join(","));
if(process.exitCode)process.exit(process.exitCode);console.log("PASS: five source SHA-256 and Git blob SHA-1 checks");
