import { useCallback,useRef, useState } from 'react'
import type { Vital, StabilityReport, Perturbation } from '../api/types'

export type Pin = {
  model:string; patient:string; hour:number; id:string; measurement:string; transformation:string
  lastChange:{hour:number;original:number|null;altered:number|null}|null
  original:number|null; altered:number|null; baseline:number|null; risk:number|null
  threshold:number; crossed:boolean|null; scope:'single fault'|'fault panel'; verdict:string
}

export function snapshot(result:Perturbation,report:StabilityReport,transformation:string):Pin {
  const i=result.hours.indexOf(result.hour)
  const j=result.hours.reduce((last,h,k)=>h<=result.hour && result.baseline_values[k]!==result.perturbed_values[k]?k:last,-1)
  const lastChange=j>=0 && j!==i?{hour:result.hours[j],original:result.baseline_values[j],altered:result.perturbed_values[j]}:null
  const panel=Object.keys(report.scenario_risks).length!==1
  return {lastChange,model:result.model_id,patient:result.patient_ref,hour:result.hour,id:result.scenario_id,
    measurement:result.measurement,transformation,original:result.baseline_values[i]??null,
    altered:result.perturbed_values[i]??null,baseline:report.baseline_risk,risk:report.scenario_risks[result.scenario_id]??null,
    threshold:report.threshold,scope:panel?'fault panel':'single fault',crossed:panel?null:report.crosses_threshold,verdict:report.verdict}
}

export function useInvestigation(){
  const [measurement,setMeasurement]=useState<Vital>('HR')
  const [family,setFamily]=useState('Under-read')
  const [playing,setPlaying]=useState(false)
  const [speed,setSpeed]=useState<'1'|'2'|'4'>('1')
  const [latest,setLatest]=useState<Pin|null>(null)
  const [pins,setPins]=useState<Pin[]>([])
  const cameras=useRef({body:{angle:10,zoom:1},risk:{angle:-.73,zoom:1}})
  const saveCamera=useCallback((kind:'body'|'risk',angle:number,zoom:number)=>{cameras.current[kind]={angle,zoom}},[])
  const pin=(item:Pin)=>setPins(previous=>{
    const same=previous.filter(p=>p.model===item.model && p.patient===item.patient && p.hour===item.hour && p.id!==item.id)
    return same.length>=3?previous:[...same,item]
  })
  return {latest,setLatest,measurement,setMeasurement,family,setFamily,playing,setPlaying,speed,setSpeed,cameras,saveCamera,pins,pin,
    unpin:(id:string)=>setPins(prev=>prev.filter(p=>p.id!==id))}
}
