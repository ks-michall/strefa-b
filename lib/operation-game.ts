export type Team={name:string;resource:string;interval:number;batch:number;stock:number;anchor:number}
export type Operation={version:1;status:"idle"|"running"|"paused"|"ended";elapsed:number;startedAt:number|null;teams:Team[]}
export const STORAGE_KEY="sb_busola_operation_v1"
export function initialOperation():Operation{
 return {version:1,status:"idle",elapsed:0,startedAt:null,teams:[
  {name:"Zespół A",resource:"Energia",interval:120,batch:5,stock:0,anchor:0},
  {name:"Zespół B",resource:"Proteiny",interval:120,batch:5,stock:0,anchor:0},
  {name:"Zespół C",resource:"Witaminy",interval:120,batch:5,stock:0,anchor:0}
 ]}
}
export function elapsedAt(s:Operation,now:number){return s.elapsed+(s.status==="running"&&s.startedAt!==null?Math.max(0,now-s.startedAt):0)}
export function teamAt(t:Team,elapsed:number){
 const interval=t.interval*1000
 const passed=Math.max(0,elapsed-t.anchor)
 const cycles=Math.floor(passed/interval)
 const rest=passed%interval
 return {stock:t.stock+cycles*t.batch,remaining:interval-rest,progress:rest/interval*100,cycles}
}
export function setStatus(s:Operation,status:Operation["status"],now:number):Operation{
 if(status==="running"&&(s.status==="idle"||s.status==="paused"))return {...s,status,startedAt:now}
 if((status==="paused"&&s.status==="running")||(status==="ended"&&(s.status==="paused"||s.status==="running")))return {...s,status,elapsed:elapsedAt(s,now),startedAt:null}
 return s
}
export function collect(s:Operation,index:number,amount:number,now:number):Operation{
 if(s.status==="idle"||s.status==="ended"||!Number.isSafeInteger(amount)||amount<=0)return s
 const t=s.teams[index];if(!t)return s
 const v=teamAt(t,elapsedAt(s,now));if(amount>v.stock)return s
 return {...s,teams:s.teams.map((x,i)=>i===index?{...x,stock:v.stock-amount,anchor:x.anchor+v.cycles*x.interval*1000}:x)}
}
export function configure(s:Operation,index:number,patch:Partial<Pick<Team,"name"|"resource"|"interval"|"batch"|"stock">>):Operation{
 if(s.status!=="idle"&&s.status!=="paused")return s
 const t=s.teams[index];if(!t)return s
 const v=teamAt(t,s.elapsed)
 const next={...t,...patch,stock:s.status==="idle"?(patch.stock??t.stock):v.stock,anchor:s.status==="idle"?0:s.elapsed}
 if(!next.name.trim()||next.name.length>40||!next.resource.trim()||next.resource.length>30||!Number.isSafeInteger(next.interval)||next.interval<10||next.interval>3600||!Number.isSafeInteger(next.batch)||next.batch<1||next.batch>100||!Number.isSafeInteger(next.stock)||next.stock<0||next.stock>100000)return s
 // Preserve partial progress when only the name or resource label changes.
 if(s.status==="paused"&&next.interval===t.interval&&next.batch===t.batch){next.anchor=t.anchor+v.cycles*t.interval*1000}
 return {...s,teams:s.teams.map((x,i)=>i===index?next:x)}
}
export function parseOperation(raw:string|null):Operation{
 if(!raw)return initialOperation()
 const s=JSON.parse(raw) as Operation
 const int=(n:unknown,min:number,max:number)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=min&&n<=max
 if(s.version!==1||!["idle","running","paused","ended"].includes(s.status)||!int(s.elapsed,0,Number.MAX_SAFE_INTEGER)||!(s.startedAt===null||int(s.startedAt,0,Number.MAX_SAFE_INTEGER))||(s.status==="running")!==(s.startedAt!==null)||!Array.isArray(s.teams)||s.teams.length!==3||s.teams.some(t=>typeof t.name!=="string"||!t.name.trim()||t.name.length>40||typeof t.resource!=="string"||!t.resource.trim()||t.resource.length>30||!int(t.interval,10,3600)||!int(t.batch,1,100)||!int(t.stock,0,Number.MAX_SAFE_INTEGER)||!int(t.anchor,0,Number.MAX_SAFE_INTEGER)))throw Error("Nie można odczytać zapisu operacji.")
 return s
}
