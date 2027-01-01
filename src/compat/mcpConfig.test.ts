import { describe, it, expect } from "vitest";
import { auditMcpConfig } from "./mcpConfig.js";
const run=(value:unknown,format:"claude-desktop"|"vscode"="claude-desktop")=>auditMcpConfig(JSON.stringify(value),format);
describe("bounded MCP compatibility preflight",()=>{
  it("accepts Claude Desktop local stdio subset",()=>{const r=run({mcpServers:{sample:{command:"node",args:["server.js"]}}});expect(r.ok).toBe(true);expect(r.networkExecuted).toBe(false);expect(r.serverCount).toBe(1)});
  it("accepts VS Code stdio and HTTPS/legacy SSE",()=>{const r=run({servers:{s:{type:"stdio",command:"node"},h:{type:"http",url:"https://example.com/mcp"},e:{type:"sse",url:"https://example.com/sse"}}},"vscode");expect(r.ok).toBe(true);expect(r.serverCount).toBe(3)});
  it("rejects malformed JSON without echoing input",()=>{expect(auditMcpConfig('{"secret":"fake"',"claude-desktop").findings[0]?.code).toBe("INVALID_JSON")});
  it("rejects incorrect root shape and format",()=>{expect(run({servers:{a:{type:"stdio",command:"node"}}}).ok).toBe(false);expect(run([]).ok).toBe(false)});
  it("rejects unknown transport",()=>{expect(run({servers:{a:{type:"websocket",url:"wss://example.com"}}},"vscode").ok).toBe(false)});
  it("rejects Claude remote transport in local subset",()=>{expect(run({mcpServers:{a:{type:"http",url:"https://example.com"}}}).ok).toBe(false)});
  it("rejects missing command and invalid args",()=>{expect(run({mcpServers:{a:{args:[false]}}}).ok).toBe(false)});
  it("rejects inline credentials but redacts values and names",()=>{const r=run({mcpServers:{"private-customer":{command:"node",env:{API_KEY:"fake-credential"}}}});expect(r.ok).toBe(false);expect(JSON.stringify(r)).not.toContain("fake-credential");expect(JSON.stringify(r)).not.toContain("private-customer")});
  it("accepts declared VS Code input reference without resolving",()=>{expect(run({servers:{a:{type:"http",url:"https://example.com/mcp",headers:{Authorization:"Bearer ${input:api-key}"}}}},"vscode").ok).toBe(true)});
  it("rejects credential-bearing URLs and non-http protocols",()=>{expect(run({servers:{a:{type:"http",url:"https://user:pass@example.com/mcp?token=secret"}}},"vscode").ok).toBe(false);expect(run({servers:{a:{type:"http",url:"file:///tmp/sock"}}},"vscode").ok).toBe(false)});
  it("rejects sensitive command arguments",()=>{expect(run({mcpServers:{a:{command:"node",args:["--api-key","fake-credential"]}}}).ok).toBe(false)});
  it("reports unsupported fields as warnings, not coverage",()=>{const r=run({mcpServers:{a:{command:"node",arbitrary:"unknown"}}});expect(r.findings.some(x=>x.code==="UNVALIDATED_FIELDS")).toBe(true)});
  it("blocks oversize, empty and overcount input",()=>{expect(auditMcpConfig(" ".repeat(65537),"vscode").ok).toBe(false);expect(run({mcpServers:{}}).ok).toBe(false);expect(run({mcpServers:Object.fromEntries(Array.from({length:101},(_,i)=>["s"+i,{command:"node"}]))}).ok).toBe(false)});
  it("does not execute commands or contact HTTP",()=>{const r=run({servers:{a:{type:"stdio",command:"not-an-executable"},h:{type:"http",url:"http://127.0.0.1:1234"}}},"vscode");expect(r.networkExecuted).toBe(false);expect(r.findings.some(x=>x.code==="PLAINTEXT_HTTP")).toBe(true);expect(r.findings.some(x=>x.code==="EXECUTION_NOT_TESTED")).toBe(true)});
});
