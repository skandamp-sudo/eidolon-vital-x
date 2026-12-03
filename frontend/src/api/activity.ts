import {useSyncExternalStore} from 'react'
type Activity={id:number;operation:string;status:string;ms:number}
let events:Activity[]=[],sequence=0
const listeners=new Set<()=>void>()
function record(event:Activity){
  events=[event,...events.filter(row=>row.id!==event.id)].slice(0,5)
  listeners.forEach(listener=>listener())
}
export function track(path:string){
  const id=++sequence,start=performance.now()
  const operation=path.split('?')[0].split('/').slice(-2).join(' / ')
  record({id,operation,status:'Requested',ms:0})
  return (status:string)=>record({id,operation,status,ms:Math.round(performance.now()-start)})
}
const subscribe=(fn:()=>void)=>{listeners.add(fn);return ()=>{listeners.delete(fn)}}
export const useActivity=()=>useSyncExternalStore(subscribe,()=>events)
