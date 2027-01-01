import express from "express";
import { handleFactoryMcp } from "../mcp/handler.js";

// Temporary public lab: only low-cost, static schema and validation operations.
const app = express();
const allowed = new Set(["xpex_factory_get_schema", "xpex_factory_validate_blueprint"]);
let windowStart = Date.now();
let requestCount = 0;
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  next();
});
app.get("/health", (_req, res) => res.json({ ok: true, service: "xpex-factory-mcp-recovery-lab", mode: "lab", commerce: false, tools: [...allowed] }));
app.get("/", (_req, res) => res.json({ service: "XPeX Factory MCP recovery lab", scope: "Static schema and synthetic blueprint validation only", commerce: false, endpoint: "/mcp" }));
app.post("/mcp", (req, res, next) => {
  if (Date.now() - windowStart >= 60_000) { windowStart = Date.now(); requestCount = 0; }
  if (++requestCount > 30) { res.status(429).json({ error: "LAB_RATE_LIMIT" }); return; }
  const origin = req.get("origin");
  if (origin && origin !== `https://${req.get("host")}`) { res.status(403).json({error:"ORIGIN_NOT_ALLOWED"}); return; }
  next();
}, express.json({limit:"64kb", strict:true}), async (req,res) => {
  const b = req.body;
  if (b?.method === "tools/call" && !allowed.has(b?.params?.name)) {
    res.status(200).json({jsonrpc:"2.0",id:b?.id??null,error:{code:-32602,message:"Tool unavailable in recovery lab"}});
    return;
  }
  const r = await handleFactoryMcp(b);
  if (r.body === null) { res.status(r.status).end(); return; }
  // Use the unmodified engine; restrict discovery to the two permitted tools.
  const result: any = r.body;
  if (b?.method === "tools/list" && Array.isArray(result?.result?.tools)) result.result.tools = result.result.tools.filter((t:any)=>allowed.has(t.name));
  if (b?.method === "initialize" && result?.result) {
    result.result.serverInfo = {name:"xpex-factory-mcp-recovery-lab",version:"0.4.1-lab"};
    result.result.instructions = "Temporary lab. Use synthetic, redacted Factory-format blueprints only. No payment, publication, external endpoint execution or ZIP compilation.";
  }
  res.status(r.status).json(result);
});
app.get("/mcp",(_req,res)=>res.status(405).set("Allow","POST").end());
app.use((err: any,_req: express.Request,res: express.Response,_next: express.NextFunction)=>{
  res.status(err?.status===413?413:400).json({error:"INVALID_LAB_REQUEST"});
});
app.listen(Number(process.env.PORT??8080),"0.0.0.0");
