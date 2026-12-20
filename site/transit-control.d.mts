export type TransitChoice = {id:string, name:string, codes:readonly string[]}
export type TransitState = {origin:string, minutes:number, time?:string}
export function filterOrigins<T extends TransitChoice>(stops:readonly T[], query:string):T[]
export function mountTransitControl(root:HTMLElement, options:{
  stops:readonly TransitChoice[], scheduled:boolean, onChange:(change:Partial<TransitState>)=>void
}):(state:TransitState)=>void
