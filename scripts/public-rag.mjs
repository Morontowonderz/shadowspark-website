import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { vocabulary, vector } from "../src/lib/rag/local.mjs";

const rootUrl = "https://shadowspark-tech.com";
const paths = "/ /about /architecture /solutions /pricing /enterprise /industries /process /faq /contact /privacy /terms /cookies /security".split(" ");
async function crawl() {
  const key = process.env.FIRECRAWL_API_KEY;
  if (!key) throw Error("Missing Firecrawl key");
  async function request(path, body) {
    const r = await fetch("https://api.firecrawl.dev/v2/crawl"+path, {
      method: body ? "POST" : "GET", redirect: "error", signal: AbortSignal.timeout(30000),
      headers: { Authorization: "Bearer "+key, "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!r.ok) throw Error("Firecrawl HTTP "+r.status);
    return r.json();
  }
  const job = await request("", {url:rootUrl, limit:25, sitemap:"only",
    includePaths:paths.map(p=>"^"+p+"$"), scrapeOptions:{formats:["markdown"],onlyMainContent:true}});
  for (let i=0;i<100;i++) {
    await sleep(5000);
    const result = await request("/"+encodeURIComponent(job.id));
    if (result.status==="completed") return result.data;
    if (result.status!=="scraping") throw Error("Crawl failed");
  }
  throw Error("Crawl timed out");
}
const docs = process.argv[2] ? JSON.parse(await readFile(process.argv[2],"utf8")) : await crawl();
const pages = new Map(docs.map(d=>[d.metadata.url,d]));
if (docs.length !== paths.length) throw Error("Unexpected page count");
const chunks = [];
for (const path of paths) {
  const url = rootUrl+path;
  const doc = pages.get(url);
  if (doc?.metadata.statusCode !== 200 || !doc.markdown?.trim()) throw Error("Invalid page "+url);
  const title = path.slice(1) || "ShadowSpark";
  const body = doc.markdown.replace(/!?\[([^\]]*)\]\([^)]*\)/g,"$1").replace(/\s+/g," ").trim();
  for (let i=0;i<body.length;) {
    let end = Math.min(i+1800,body.length);
    if(end<body.length) end=Math.max(i+900,body.lastIndexOf(" ",end));
    const text=body.slice(i,end).trim();
    const id=createHash("sha256").update(url+"\n"+text).digest("hex");
    chunks.push({id,url,title,text});
    i=end;
  }
}
const texts=chunks.map(c=>(c.title+" ").repeat(6)+c.text);
const vocab=vocabulary(texts);
const index={version:1,embeddingModel:"tfidf-v1",source:{rootUrl},vocabulary:vocab,
  chunks:chunks.map((c,i)=>({...c,embedding:vector(texts[i],vocab)}))};
if (!vocab.length || !index.chunks.every(c=>c.embedding.some(Boolean))) throw Error("Invalid vectors");
const dest="data/rag/public.json";
const prior=JSON.parse(await readFile(dest,"utf8").catch(()=>"null"));
if (JSON.stringify(prior?.chunks)!==JSON.stringify(index.chunks)||JSON.stringify(prior?.vocabulary)!==JSON.stringify(vocab))
  await writeFile(dest,JSON.stringify({...index,createdAt:new Date().toISOString()})+"\n");
console.log(pages.size,"pages",chunks.length,"chunks",vocab.length,"terms");
