"use client"
import {useState} from "react"
import type {ChemistryTask} from "../lib/season-view"

function LeafSample({sample}:{sample:ChemistryTask["samples"][number]}){
 const yellow=sample.appearance==="yellow"
 const fill=yellow?"#c8bd60":"#628d50",vein=yellow?"#8b9148":"#aec995"
 return <div style={{flex:"1 1 130px",background:"#142630",border:"1px solid #41685a",borderRadius:12,padding:12,minWidth:0}}>
  <svg viewBox="0 0 170 110" role="img" aria-label={sample.description} style={{width:"100%",maxHeight:115,display:"block"}}>
   <rect x="1" y="1" width="168" height="108" rx="8" fill="#1e3434"/>
   <path d="M32 92C43 73 43 20 130 14C136 72 102 102 32 92Z" fill={fill} stroke={vein} strokeWidth="1.5"/>
   <path d="M22 104Q65 67 130 14M47 83Q55 59 64 42M65 70Q86 75 110 67M82 55Q87 39 96 29M104 37Q120 44 128 39" fill="none" stroke={vein} strokeWidth="2" strokeLinecap="round"/>
  </svg>
  <strong style={{display:"block",marginTop:8,fontSize:13}}>{sample.label}</strong>
  <p style={{fontSize:13,margin:"4px 0 0"}}>{sample.description}</p>
 </div>
}
export function ChemistryMission({task,busy,act}:{task:ChemistryTask;busy:boolean;act:(a:Record<string,unknown>)=>void}){
 const [value,setValue]=useState("")
 const [invalid,setInvalid]=useState(false)
 const parsed=Number(value.trim().replace(",","."))
 const valid=/^\d+(?:[.,]\d+)?$/.test(value.trim())&&Number.isFinite(parsed)&&parsed>0&&parsed<=100000
 return <section className="sb-season-personal" aria-labelledby="chem-title">
 <p className="sb-season-kicker">BIOSTACJA / RAPORT TECHNICZNY</p>
 <h3 id="chem-title">{task.title}</h3>
 <p>{task.intro}</p>
 <div style={{display:"flex",flexWrap:"wrap",gap:10}}>{task.samples.map(sample=><LeafSample key={sample.label} sample={sample}/>)}</div>
 <small>Ilustracje schematyczne próbek.</small>
 <p className="sb-season-context"><strong>Pan Kacper:</strong> „{task.quote}”</p>
 <div style={{background:"#142630",borderRadius:12,padding:14,border:"1px solid #41685a"}}>
  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:6}}><strong>Analiza pożywki</strong><strong style={{color:"#c5ef9b"}}>{task.volume} l</strong></div>
  <table style={{width:"100%",borderCollapse:"collapse",fontSize:14,marginTop:8}}><thead><tr style={{textAlign:"left"}}><th style={{padding:"8px 0"}}>Anion</th><th style={{padding:"8px 0",textAlign:"right"}}>Stężenie (mg/l)</th></tr></thead><tbody>{task.ions.map(row=><tr key={row.ion} style={{borderTop:"1px solid #41685a"}}><td style={{padding:"9px 0"}}>{row.ion}</td><td style={{padding:"9px 0",textAlign:"right"}}>{row.value}</td></tr>)}</tbody></table>
 </div>
 <div style={{marginTop:16,padding:14,border:"1px solid #72956a",borderRadius:12,background:"#1b3938"}}>
 <p className="sb-season-kicker">TWÓJ PRZYDZIAŁ</p><h3 style={{margin:"6px 0"}}>Roztwór {task.variant}</h3>
 <p style={{margin:"4px 0"}}>Stężenie jonów azotanowych(V): <strong>{task.molarity} mol/dm³</strong></p>
 <p>{task.question}</p>
 {!task.solved&&!task.closed&&<form onSubmit={event=>{event.preventDefault();if(!valid){setInvalid(true);return}setInvalid(false);act({action:"chemistry",ml:parsed})}}>
 <label htmlFor="sb-chem-volume" style={{display:"block",fontWeight:600,marginBottom:6}}>Objętość dodawanego roztworu (ml)</label>
 <input id="sb-chem-volume" type="text" inputMode="decimal" maxLength={14} placeholder="Wpisz wynik" value={value} disabled={busy} onChange={event=>{setValue(event.target.value);setInvalid(false)}} style={{width:"100%",borderRadius:8,border:"1px solid #72956a",padding:12,fontSize:16,background:"#e9f2e7",color:"#142630"}} aria-invalid={invalid}/>
 {invalid&&<p role="alert">Podaj dodatnią liczbę mililitrów.</p>}
 <button type="submit" className="sb-season-choice" disabled={busy||!value.trim()}>{busy?"Zapisuję raport…":"Sprawdź obliczenia"}</button>
 </form>}
 <div aria-live="polite">
 {task.attempts>0&&<p className="sb-season-note">Ostatnia odpowiedź: {task.last?.toLocaleString("pl-PL")} ml.</p>}
 {task.feedback&&<p style={{fontWeight:task.solved?700:400,color:task.solved?"#c5ef9b":"#d8e6d3"}}>{task.solved?"✓ ":""}{task.feedback}</p>}
 {task.closed&&!task.solved&&<p className="sb-season-note">Zadanie zostało zamknięte wraz z finałem sezonu.</p>}
 </div>
 </div>
 {task.communitySolved&&<p className="sb-season-context">Wspólnota otrzymała już poprawny raport dotyczący pożywki. Obserwacja upraw będzie kontynuowana.</p>}
 <small>To dodatkowe zadanie fabularne. Nie zmienia punktów żywności ani morale i nie blokuje wyprawy.</small>
 </section>
}
