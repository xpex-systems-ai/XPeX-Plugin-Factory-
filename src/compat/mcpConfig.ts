export type ConfigFormat = "claude-desktop" | "vscode";
type Finding = { severity: "error" | "warning"; code: string; path: string; message: string };
export type ConfigReport = { format: ConfigFormat; ok: boolean; serverCount: number; findings: Finding[]; scope: "static-configuration-subset"; networkExecuted: false };
const MAX_BYTES = 65536;
const own = (o: object, key: string): boolean => Object.hasOwn(o,key);
const obj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const sensitive = /api.?key|token|secret|pass(word|phrase)|credential|private.?key|authorization|cookie/i;
const reference = /^(?:Bearer )?\$\{(?:env|input):[\w.-]+\}$/i;
const secretPattern = /(?:\bsk-[\w-]{20,}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:sk|rk|whsec)_(?:live|test)_[\w-]{16,}|\bBearer\s+[\w.~-]{16,})/i;
const stdio = new Set(["command","args","env","cwd","type"]);
const remote = new Set(["type","url","headers"]);
const safeOwnKeys = (v: Record<string,unknown>) => Object.keys(v);
export function auditMcpConfig(raw: string, format: ConfigFormat): ConfigReport {
  const findings: Finding[] = [];
  let serverCount = 0;
  const add = (severity: Finding["severity"], code: string, path: string, message: string) => findings.push({severity,code,path,message});
  const result = (): ConfigReport => ({format,ok: !findings.some(f=>f.severity==="error"),serverCount,findings,scope:"static-configuration-subset",networkExecuted:false});
  if (format !== "claude-desktop" && format !== "vscode") { add("error","UNSUPPORTED_FORMAT","$","Select a supported configuration format."); return result(); }
  if (Buffer.byteLength(raw,"utf8") > MAX_BYTES) { add("error","SIZE_LIMIT","$","Input exceeds the 64 KiB limit."); return result(); }
  let parsed: unknown;
  try { parsed=JSON.parse(raw); } catch { add("error","INVALID_JSON","$","Expected strict JSON; JSONC is not supported in this lab."); return result(); }
  if (!obj(parsed)) { add("error","ROOT_OBJECT","$","Expected a JSON object."); return result(); }
  const key = format === "claude-desktop" ? "mcpServers" : "servers";
  const servers = parsed[key];
  if (!own(parsed,key) || !obj(servers)) { add("error","SERVERS_MAP","$."+key,"Expected a server map for the selected format."); return result(); }
  const entries=Object.entries(servers);
  serverCount=entries.length;
  if (!entries.length || entries.length>100) { add("error","SERVER_COUNT","$."+key,"Expected 1 to 100 servers."); return result(); }
  if (Object.keys(parsed).some(k=>k!==key && !(format==="vscode"&&k==="inputs"))) add("warning","UNVALIDATED_ROOT_FIELDS","$","Other root fields are outside the supported subset.");
  if (format==="vscode" && own(parsed,"inputs") && !Array.isArray(parsed.inputs)) add("error","INPUTS_ARRAY","$.inputs","Expected an array.");
  else if (format==="vscode"&&own(parsed,"inputs")) add("warning","INPUTS_NOT_VALIDATED","$.inputs","Input definitions do not get resolved or evaluated.");
  entries.forEach(([name,entry],i)=>{
    const p="$."+key+"["+i+"]"; // Never echo caller-provided names, values or URLs.
    if (!str(name)||["__proto__","constructor","prototype"].includes(name)) add("error","SERVER_NAME",p,"Invalid server identifier.");
    if(!obj(entry)){add("error","SERVER_OBJECT",p,"Expected a server configuration object.");return;}
    const type = format==="claude-desktop" ? (own(entry,"type") ? entry.type : "stdio") : entry.type;
    if(format==="claude-desktop" && type!=="stdio"){add("error","UNSUPPORTED_TRANSPORT",p,"Claude Desktop subset supports local stdio only.");return;}
    if(type!=="stdio" && type!=="http" && type!=="sse"){add("error","UNSUPPORTED_TRANSPORT",p,"Expected an explicit supported transport.");return;}
    const allowed=type==="stdio"?stdio:remote;
    if(safeOwnKeys(entry).some(k=>!allowed.has(k))) add("warning","UNVALIDATED_FIELDS",p,"One or more fields are outside this validation subset.");
    const map=(value:unknown,path:string)=>{
      if(!obj(value)){add("error","STRING_MAP",path,"Expected a map of string values.");return;}
      for(const [k,v] of Object.entries(value)){
        if(!str(k)||typeof v!=="string"){add("error","STRING_MAP_ENTRY",path,"Expected non-empty keys and string values.");continue;}
        if((sensitive.test(k)&&v.trim()&&!reference.test(v))||secretPattern.test(v)) add("error","POSSIBLE_INLINE_SECRET",path,"Possible inline credential; use a client-supported secret reference instead.");
      }
    };
    if(type==="stdio"){
      if(!str(entry.command)) add("error","COMMAND_REQUIRED",p+".command","Expected a non-empty executable string.");
      else if(secretPattern.test(entry.command)) add("error","POSSIBLE_INLINE_SECRET",p+".command","Possible inline credential.");
      if(own(entry,"args")){
        if(!Array.isArray(entry.args)||entry.args.some(v=>typeof v!=="string")) add("error","ARGS_ARRAY",p+".args","Expected an array of strings.");
        else { const args=entry.args as string[]; if(args.some((v,i)=>secretPattern.test(v)||(/^--?(?:api[-_]?key|token|password|secret)(?:=|$)/i.test(v)&&(!reference.test(v.split("=")[1]??args[i+1]??""))))) add("error","POSSIBLE_INLINE_SECRET",p+".args","Possible inline credential; do not place secrets in arguments."); }
      }
      if(own(entry,"env")) map(entry.env,p+".env");
      if(own(entry,"cwd")&&!str(entry.cwd)) add("error","CWD_STRING",p+".cwd","Expected a non-empty directory string.");
      add("warning","EXECUTION_NOT_TESTED",p,"Local executable, arguments and permissions are not executed or verified.");
    } else {
      if(!str(entry.url)) add("error","URL_REQUIRED",p+".url","Expected a URL string.");
      else {
        try {
          const url=new URL(entry.url);
          if(url.protocol!=="https:"&&url.protocol!=="http:") add("error","URL_PROTOCOL",p+".url","Only HTTP and HTTPS are supported in this subset.");
          if(url.username||url.password||Array.from(url.searchParams.keys()).some(k=>sensitive.test(k))) add("error","POSSIBLE_INLINE_SECRET",p+".url","URL may contain credentials.");
          if(url.protocol==="http:") add("warning","PLAINTEXT_HTTP",p+".url","HTTP does not protect traffic; verify whether this is an intentional local connection.");
        }catch{add("error","URL_INVALID",p+".url","Expected an absolute HTTP or HTTPS URL.");}
      }
      if(own(entry,"headers")) map(entry.headers,p+".headers");
      if(type==="sse") add("warning","LEGACY_SSE",p,"Legacy SSE configuration; runtime support is not verified.");
      add("warning","ENDPOINT_NOT_CONTACTED",p,"No connection, authentication, TLS validation or MCP handshake was performed.");
    }
  });
  return result();
}
