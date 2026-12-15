import { useState } from 'react'

type Pins = Record<string,number>
const bucket='pk-lab:replay-moments:v1'

export function useMoments(){
  const [pins,setPins]=useState<Pins>(()=>{
    try{
      const parsed=JSON.parse(localStorage.getItem(bucket)??'{}')
      return Object.fromEntries(Object.entries(parsed).filter(([key,n])=>
        /^\d{10}-\d+$/.test(key)&&typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=500)) as Pins
    }catch{return {}}
  })
  const [temporary,setTemporary]=useState(false)
  function save(key:string,frame?:number){
    const next={...pins}
    if(frame===undefined)delete next[key]
    else next[key]=frame
    setPins(next)
    try{localStorage.setItem(bucket,JSON.stringify(next));setTemporary(false)}
    catch{setTemporary(true)}
  }
  return {pins,save,temporary}
}
