import * as E from '../domain/engine'
import * as G from '../domain/planner'
import * as P from '../domain/preferences'
import * as Q from '../domain/meeting'
import * as Z from '../data/zones'
import {plain,type Clock,type City,type Local,type State,type Config,type Groups,type Group,type Metadata,type Wall,type Site} from '../domain/types'
import * as C from '../domain/clock-change'
import {createSession} from '../state/session'
import {mountDialogs} from './dialogs'
import {$,t,zh,setText,svg,targetOf} from './dom'
export type Selection={start:number;duration:number;home:string;ids:string[];meta:Metadata}
export type Ports=ReturnType<typeof createSession>&ReturnType<typeof mountDialogs>&{
name:(c:Clock)=>string;persist:()=>void;update:(force?:boolean)=>void;openDate:(c:Clock)=>void
localLabel:(ms:number,id:string)=>string;clockLabel:(p:Wall)=>string;dateText:(p:Wall,short?:boolean)=>string;dayDelta:(a:Wall,b:Wall)=>number;locale:()=>string;pad:(n:number)=>string
selectTime:(ms:number,save?:boolean)=>void;finishMotion:()=>void;choose:(selection:Selection)=>void
openShare:(ms:number,ids:readonly string[],kind?:string,duration?:number|null,meta?:Metadata)=>void
downloadCalendar:(a:number,b:number,ids:readonly string[],meta:Metadata)=>void
}
