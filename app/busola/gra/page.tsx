"use client"
import {useEffect,useState} from "react"
import Link from "next/link"
import {initialOperation,parseOperation,elapsedAt,teamAt,setStatus,collect,configure,STORAGE_KEY,type Operation,type Team} from "../../../lib/operation-game"
import "./operation.css"

const colors=["#e5c365","#e18888","#a6d88c"]
function clock(ms:number,full=false){
 const seconds=Math.max(0,Math.floor(ms/1000))
 const pad=(n:number)=>String(n).padStart(2,"0")
 return full?pad(Math.floor(seconds/3600))+":"+pad(Math.floor(seconds/60)%60)+":"+pad(seconds%60):pad(Math.floor(seconds/60))+":"+pad(seconds%60)
}
function TeamSettings({team,paused,onSave}:{team:Team;paused:boolean;onSave:(p:Partial<Team>)=>void}){
 const [name,setName]=useState(team.name),[resource,setResource]=useState(team.resource)
 const [interval,setInterval]=useState(String(team.interval)),[batch,setBatch]=useState(String(team.batch)),[stock,setStock]=useState(String(team.stock))
 return <details className="sb-op-settings">
 <summary>Ustawienia produkcji</summary>
 <form onSubmit={e=>{e.preventDefault();onSave({name:name.trim(),resource:resource.trim(),interval:Number(interval),batch:Number(batch),...(!paused?{stock:Number(stock)}:{})})}}>
 <label>Nazwa zespołu<input value={name} onChange={e=>setName(e.target.value)} required maxLength={40}/></label>
 <label>Surowiec<input value={resource} onChange={e=>setResource(e.target.value)} required maxLength={30}/></label>
 <label>Czas partii (s)<input type="number" min={10} max={3600} step={1} value={interval} onChange={e=>setInterval(e.target.value)} required/></label>
 <label>Wielkość partii<input type="number" min={1} max={100} step={1} value={batch} onChange={e=>setBatch(e.target.value)} required/></label>
 {!paused&&<label>Zapas startowy do odbioru<input type="number" min={0} max={100000} step={1} value={stock} onChange={e=>setStock(e.target.value)} required/></label>}
 <button type="submit">Zapisz ustawienia</button>
 </form></details>
}
export default function GamePage(){
 const [game,setGame]=useState<Operation|null>(null),[now,setNow]=useState(0),[error,setError]=useState("")
 useEffect(()=>{
  function read(){try{setGame(parseOperation(localStorage.getItem(STORAGE_KEY)));setNow(Date.now());setError("")}catch(e){setError(e instanceof Error?e.message:"Błąd zapisu lokalnego.")}}
  read()
  const timer=window.setInterval(()=>setNow(Date.now()),250)
  const sync=(e:StorageEvent)=>{if(e.key===STORAGE_KEY||e.key===null)read()}
  window.addEventListener("storage",sync)
  return()=>{window.clearInterval(timer);window.removeEventListener("storage",sync)}
 },[])
 function change(fn:(s:Operation,t:number)=>Operation){
  try{
   const t=Date.now(),s=parseOperation(localStorage.getItem(STORAGE_KEY)),next=fn(s,t)
   if(next===s){setGame(s);setNow(t);return}
   localStorage.setItem(STORAGE_KEY,JSON.stringify(next));setGame(next);setNow(t);setError("")
  }catch(e){setError(e instanceof Error?e.message:"Nie udało się zapisać operacji.")}
 }
 function reset(){
  if(!window.confirm("Wyzerować całą operację? Dotychczasowy czas i zapasy do odbioru zostaną skasowane."))return
  try{const s=initialOperation();localStorage.setItem(STORAGE_KEY,JSON.stringify(s));setGame(s);setNow(Date.now());setError("")}catch{setError("Nie udało się zapisać nowej operacji.")}
 }
 async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()}catch{setError("Tryb pełnoekranowy jest niedostępny w tej przeglądarce.")}}
 const elapsed=game?elapsedAt(game,now):0
 return <main className="sb-operation">
 <div className="sb-op-wrap">
 <div className="sb-op-toolbar"><Link href="/busola">← Busola</Link><button type="button" onClick={()=>void fullscreen()} aria-label="Przełącz pełny ekran">⛶ Pełny ekran</button></div>
 {error&&<p role="alert" className="sb-op-error">{error}</p>}
 {!game?<p>{error?"Nie udało się wczytać operacji.":"Wczytywanie…"}</p>:<>
 <header className="sb-op-clock"><span>CZAS OPERACJI</span><strong>{clock(elapsed,true)}</strong><small>{game.status==="idle"?"Gotowość":game.status==="running"?"Operacja trwa":game.status==="paused"?"Wstrzymano":"Operacja zakończona"}</small></header>
 <div className="sb-op-teams">{game.teams.map((team,i)=>{
 const v=teamAt(team,elapsed),canCollect=game.status!=="idle"&&v.stock>0
 const nextTime=Math.ceil(v.remaining/1000)*1000
 return <section className="sb-op-team" key={i} style={{"--team-color":colors[i]} as React.CSSProperties}>
 <header><h2>{team.name}</h2><p>{team.resource.toUpperCase()}</p></header>
 <div className="sb-op-stock"><span>DO ODBIORU</span><strong>{v.stock}</strong></div>
 <div className="sb-op-cycle"><span>Następna partia: +{team.batch}</span><b>{game.status==="ended"?"—":clock(nextTime)}</b></div>
 <div className="sb-op-bar" role="progressbar" aria-label={"Produkcja: "+team.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(v.progress)}><div style={{width:v.progress+"%"}}/></div>
 <div className="sb-op-actions">
 <button type="button" disabled={!canCollect||v.stock<team.batch} onClick={()=>change((s,t)=>collect(s,i,s.teams[i].batch,t))}>Wydaj {team.batch}</button>
 <button type="button" disabled={!canCollect||v.stock<team.batch*2} onClick={()=>change((s,t)=>collect(s,i,s.teams[i].batch*2,t))}>Wydaj {team.batch*2}</button>
 <button type="button" disabled={!canCollect} onClick={()=>change((s,t)=>collect(s,i,teamAt(s.teams[i],elapsedAt(s,t)).stock,t))}>Wydaj wszystko</button>
 </div>
 {(game.status==="idle"||game.status==="paused")&&<TeamSettings key={team.name+"|"+team.resource+"|"+team.interval+"|"+team.batch+"|"+team.stock+"|"+game.status} team={team} paused={game.status==="paused"} onSave={p=>change(s=>configure(s,i,p))}/>}
 </section>})}</div>
 <div className="sb-op-controls">
 {game.status==="idle"&&<button className="sb-op-start" type="button" onClick={()=>change((s,t)=>setStatus(s,"running",t))}>Rozpocznij operację</button>}
 {game.status==="running"&&<button type="button" onClick={()=>change((s,t)=>setStatus(s,"paused",t))}>Wstrzymaj produkcję</button>}
 {game.status==="paused"&&<button className="sb-op-start" type="button" onClick={()=>change((s,t)=>setStatus(s,"running",t))}>Wznów produkcję</button>}
 {(game.status==="running"||game.status==="paused")&&<button type="button" onClick={()=>{if(window.confirm("Zakończyć operację? Produkcja przestanie się naliczać."))change((s,t)=>setStatus(s,"ended",t))}}>Zakończ operację</button>}
 {game.status==="ended"&&<button type="button" onClick={reset}>Nowa operacja</button>}
 </div>
 </>}
 </div></main>
}
