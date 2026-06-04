import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#eab308";
const ABI = [
  { name:"createSale", type:"function", stateMutability:"nonpayable", inputs:[{name:"name",type:"string"},{name:"hardCap",type:"uint256"},{name:"duration",type:"uint256"}], outputs:[{type:"uint256"}] },
  { name:"contribute", type:"function", stateMutability:"payable", inputs:[{name:"id",type:"uint256"}], outputs:[] },
  { name:"finalize", type:"function", stateMutability:"nonpayable", inputs:[{name:"id",type:"uint256"}], outputs:[] },
  { name:"sales", type:"function", stateMutability:"view", inputs:[{name:"id",type:"uint256"}], outputs:[{type:"address"},{type:"string"},{type:"uint256"},{type:"uint256"},{type:"uint256"},{type:"bool"}] },
  { name:"totalSales", type:"function", stateMutability:"view", inputs:[], outputs:[{type:"uint256"}] },
  { name:"getContribution", type:"function", stateMutability:"view", inputs:[{name:"id",type:"uint256"},{name:"user",type:"address"}], outputs:[{type:"uint256"}] },
] as const;
const s: Record<string, React.CSSProperties> = {
  page:{minHeight:"100vh",background:"#080b14",color:"#e2e8f0",fontFamily:"Inter,sans-serif",padding:"24px"},
  header:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:32},
  title:{fontSize:24,fontWeight:700,color:ACCENT},
  tabs:{display:"flex",gap:8,marginBottom:24},
  tab:(a:boolean)=>({padding:"8px 20px",borderRadius:8,border:"none",cursor:"pointer",background:a?ACCENT:"#1e2533",color:a?"#000":"#94a3b8",fontWeight:600}),
  card:{background:"#111827",borderRadius:12,padding:20,marginBottom:16,border:"1px solid #1e2533"},
  label:{display:"block",fontSize:13,color:"#94a3b8",marginBottom:6},
  input:{width:"100%",background:"#1e2533",border:"1px solid #374151",borderRadius:8,padding:"10px 14px",color:"#e2e8f0",fontSize:14,boxSizing:"border-box" as const,marginBottom:14},
  btn:{background:ACCENT,color:"#000",border:"none",borderRadius:8,padding:"10px 20px",fontWeight:700,cursor:"pointer",fontSize:14},
};
function SaleCard({id,address:addr}:{id:bigint;address?:string}){
  const {data}=useReadContract({address:ADDR,abi:ABI,functionName:"sales",args:[id]});
  const {data:myContrib}=useReadContract({address:ADDR,abi:ABI,functionName:"getContribution",args:[id,addr??("0x0" as `0x${string}`)]});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading}=useWaitForTransactionReceipt({hash});
  if(!data)return null;
  const [creator,saleName,cap,raised,,finalized]=data as [string,string,bigint,bigint,bigint,boolean];
  const pct=cap>0n?Math.round(Number(raised)*100/Number(cap)):0;
  return(<div style={s.card}>
    <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
      <span style={{fontWeight:700}}>🚀 {saleName}</span>
      <span style={{fontSize:11,padding:"2px 8px",borderRadius:12,background:finalized?"#1e2533":ACCENT+"22",color:finalized?"#64748b":ACCENT}}>{finalized?"Finalized":"Active"}</span>
    </div>
    <div style={{fontSize:13,marginBottom:8}}>Raised: <span style={{color:ACCENT,fontWeight:700}}>{formatEther(raised)}/{formatEther(cap)} ETH</span> ({pct}%)</div>
    <div style={{background:"#1e2533",borderRadius:4,height:6,marginBottom:10}}><div style={{background:ACCENT,height:6,borderRadius:4,width:pct+"%"}}/></div>
    {myContrib&&(myContrib as bigint)>0n&&<div style={{fontSize:12,color:"#64748b",marginBottom:8}}>Your contribution: {formatEther(myContrib as bigint)} ETH</div>}
    {!finalized&&<><input type="number" placeholder="ETH to contribute" id={`c${id}`} style={{background:"#1e2533",border:"1px solid #374151",borderRadius:6,padding:"6px 10px",color:"#e2e8f0",fontSize:12,width:120,marginRight:8}}/>
    <button style={{background:ACCENT,color:"#000",border:"none",borderRadius:6,padding:"6px 12px",fontWeight:700,cursor:"pointer",fontSize:12,opacity:isPending||isLoading?.6:1}} disabled={isPending||isLoading}
      onClick={()=>{const v=(document.getElementById(`c${id}`) as HTMLInputElement)?.value||"0";writeContract({address:ADDR,abi:ABI,functionName:"contribute",args:[id],value:parseEther(v)});}}>Contribute</button>
    {creator.toLowerCase()===addr?.toLowerCase()&&<button style={{background:"#4ade80",color:"#000",border:"none",borderRadius:6,padding:"6px 12px",fontWeight:700,cursor:"pointer",fontSize:12,marginLeft:8}} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"finalize",args:[id]})}>Finalize</button>}
    </>}
  </div>);
}
export default function App(){
  const {isConnected,address}=useAccount();
  const [tab,setTab]=useState<"sales"|"create">("sales");
  const [form,setForm]=useState({name:"",cap:"1",days:"7"});
  const {data:total}=useReadContract({address:ADDR,abi:ABI,functionName:"totalSales"});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading}=useWaitForTransactionReceipt({hash});
  const allIds=total?Array.from({length:Number(total)},(_,i)=>BigInt(i)):[];
  return(<div style={s.page}>
    <div style={s.header}><div><div style={s.title}>🚀 WavePad</div><div style={{fontSize:13,color:"#64748b"}}>Token launchpad • {total?.toString()??0} sales</div></div><ConnectButton/></div>
    {!isConnected?<div style={{textAlign:"center",padding:60,color:"#64748b"}}>Connect wallet to participate</div>:(
    <><div style={s.tabs}>
      <button style={s.tab(tab==="sales")} onClick={()=>setTab("sales")}>Sales</button>
      <button style={s.tab(tab==="create")} onClick={()=>setTab("create")}>Create Sale</button>
    </div>
    {tab==="sales"&&<div>{allIds.length?[...allIds].reverse().map(id=><SaleCard key={id.toString()} id={id} address={address}/>):<div style={{color:"#64748b",padding:20}}>No sales yet</div>}</div>}
    {tab==="create"&&<div style={s.card}>
      <div style={{fontWeight:700,marginBottom:16}}>Launch Sale</div>
      <label style={s.label}>Sale Name</label><input style={s.input} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="My Token Sale..."/>
      <label style={s.label}>Hard Cap (ETH)</label><input type="number" style={s.input} value={form.cap} onChange={e=>setForm({...form,cap:e.target.value})} step="0.1"/>
      <label style={s.label}>Duration (days)</label><input type="number" style={s.input} value={form.days} onChange={e=>setForm({...form,days:e.target.value})} min="1"/>
      <button style={{...s.btn,opacity:isPending||isLoading?.6:1}} disabled={isPending||isLoading} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"createSale",args:[form.name,parseEther(form.cap||"0"),BigInt(Number(form.days)*86400)]})}>
        {isPending||isLoading?"Launching...":"Launch 🚀"}
      </button>
    </div>}
    </>)}
  </div>);
}