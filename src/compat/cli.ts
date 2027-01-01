import { open } from "node:fs/promises";
import { auditMcpConfig, type ConfigFormat } from "./mcpConfig.js";
const [, , format, filename]=process.argv;
if ((format!=="claude-desktop" && format!=="vscode") || !filename) {
  console.error("Usage: node dist/compat/cli.js claude-desktop|vscode sanitized-config.json");
  process.exit(2);
}
let raw:string;
try {
  const file=await open(filename,"r");
  try {
    const buffer=Buffer.alloc(65537);
    const {bytesRead}=await file.read(buffer,0,buffer.length,0);
    if(bytesRead>65536) { console.error("Input exceeds 64 KiB"); process.exit(2); }
    raw=buffer.subarray(0,bytesRead).toString("utf8");
  } finally { await file.close(); }
} catch { console.error("Unable to read sanitized configuration."); process.exit(2); }
const report=auditMcpConfig(raw,format as ConfigFormat);
console.log(JSON.stringify(report,null,2));
process.exitCode=report.ok?0:1;
