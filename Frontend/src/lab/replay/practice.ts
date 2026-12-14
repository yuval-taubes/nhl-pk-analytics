import type { Clip, XY } from './geometry.ts'

// Original chalkboard drills in feet, independent of the private replay library.
// Each row holds time (tenths of a second), x and y. Linear between marks.
type Route = [number,number,number][]
function sample(path:Route,t:number):XY{
  for(let j=1;j<path.length;j++){
    const [end,x,y]=path[j], [start,a,b]=path[j-1]
    if(t<=end)return [a+(x-a)*(t-start)/(end-start),b+(y-b)*(t-start)/(end-start)]
  }
  const [,x,y]=path[path.length-1]
  return [x,y]
}

const roles=['Wall','Weak side','Point','Bumper','Net front','High left','High right','Low left','Low right','Goalie','Goalie']
const numbers=[18,24,6,13,39,8,15,4,21,30,31]
const players=roles.map((name,i)=>({id:i+1,name,number:numbers[i],attack:i<5||i===9,goalie:i>=9}))

export function practice(cover:boolean):Clip{
  const routes:Route[]=[
    [[0,54,30],[26,58,28],[40,61,27],[50,64,26]],
    [[0,56,-29],[26,60,-25],[40,65,-23],[50,69,-21]],
    [[0,33,-6],[20,35,4],[50,40,12]],
    [[0,61,4],[25,60,6],[42,57,1],[50,60,-3]],
    [[0,81,-6],[34,81,1],[50,82,6]],
    [[0,51,11],[28,54,16],[40,54,22],[50,59,23]],
    [[0,54,-11],[26,58,-10],[32,62,-9],[39,53,-6],[50,60,-13]],
    [[0,74,10],[30,72,14],[39,71,18],[50,79,10]],
    [[0,77,-10],[26,74,-13],[39,cover?65:75,-12],[50,cover?64:77,-13]],
    [[0,-89,0]],[[0,86,0],[38,85,3],[50,85,-3],[53,86,-4]],
    [[0,34,-5],[20,36,4],[26,59,27],[40,62,26],[48,68,-20],[50,70,-20],[53,90,1]],
  ]
  const frames=Array.from({length:54},(_,t)=>routes.map(route=>sample(route,t)))
  return {key:cover?'drill-cover':'drill-seam',practice:true,players,pp:'Mint',pk:'Blue',
    length:50,first:0,release:50,spots:frames.slice(0,51),finish:frames.slice(51),
    id:cover?-2:-1,scorer:2,name:'Weak side',year:0,date:'',clock:'',period:0,
    video:'',window:null,error:0,sign:1,shiftSource:'synthetic',ns:0,ew:0}
}
