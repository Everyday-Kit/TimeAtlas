const clamp=(x:number)=>Math.max(0,Math.min(1,x));
function smooth(x:number){x=clamp(x);return x*x*(3-2*x);}
const linear=(x:number)=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
function lab(hex:string){
 const [r=0,g=0,b=0]=hex.match(/../g)!.map(x=>linear(parseInt(x,16)/255));
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
 const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
 const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];
}
function rgb([L=0,a=0,b=0]:number[]){
 const l=(L+.3963377774*a+.2158037573*b)**3;
 const m=(L-.1055613458*a-.0638541728*b)**3;
 const s=(L-.0894841775*a-1.291485548*b)**3;
 return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]
  .map(v=>Math.round(255*clamp(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)));
}
const mix=(a:number[],b:number[],t:number)=>a.map((x,i)=>x+(b[i]!-x)*t);
const luminance=(rgb:number[])=>rgb.reduce((n,c,i)=>n+linear(c/255)*[.2126,.7152,.0722][i]!,0);
function contrast(a:number[],b:number[]){
 const x=luminance(a),y=luminance(b);
 return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
const tokens=[
 // background, foreground, skyline, sunlight, moonlight
 ["163c60","f1f7ff","b1d3ee","ffbc7c","deedff"],
 ["f7e9c9","624b2d","947244","b26c24","916e44"],
 ["f3e4d8","623e31","a26345","b56d37","875e54"],
 ["e4f0ff","16395c","1c537a","a16e27","688ba6"],
 ["4d402b","fff0cf","e5c68f","ffce88","faebc4"],
 ["503b36","ffe8d7","e8b897","ffbf8f","f8d8bd"],
 ["253b50","e4f1ff","a4c9e5","ffda91","c6e1f6"]
].map(row=>row.map(lab));
function palette(alt:number,motion:number,dark:boolean){
 const k=dark?4:1,morning=smooth(.5+motion*5),twilight=smooth((alt+12)/12),day=smooth(alt/6);
 const channel=(i:number)=>{ const night=tokens[0]![i]!;
  const warm=mix(tokens[k+1]![i]!,tokens[k]![i]!,morning);
  return rgb(mix(mix(night,warm,twilight),tokens[k+2]![i]!,day));
 };const [bg,text,line,sun,moon]=[channel(0),channel(1),channel(2),channel(3),channel(4)] as const
 // An uninterrupted light-to-dark ink blend would pass through the background.
 // Choose the readable polarity and tint toward the target while preserving 4.5:1.
 let ink=text;
 if(contrast(bg,ink)<4.5){
  const edge=luminance(bg)>.179?[0,0,0]:[255,255,255];
  ink=edge;
  for(let i=1;i<=20;i++){
   const next=mix(edge,text,i/20).map(Math.round);
   if(contrast(bg,next)<4.5)break;
   ink=next;
  }
 }
 return {bg,ink,line,sun,moon,morning,twilight,day};
}
const names=[
 ["New moon","新月"],["Waxing crescent","蛾眉月"],["First quarter","上弦月"],
 ["Waxing gibbous","盈凸月"],["Full moon","满月"],["Waning gibbous","亏凸月"],
 ["Last quarter","下弦月"],["Waning crescent","残月"]
];
function phaseLabel(angle:number,zh:boolean){
 return names[Math.floor((((angle%360)+360)%360+22.5)/45)%8]![zh?1:0]!;
}
// A right-facing illuminated disk. Rotate the whole path toward the bright limb.
function disk(light:number){
 if(!Number.isFinite(light)||light<=0)return "";
 const outer="M0 -10A10 10 0 0 1 0 10";
 if(light>=1)return outer+"A10 10 0 0 1 0 -10Z";
 const width=10*(1-2*light);
 return outer+(Math.abs(width)<1e-6?"L0 -10":"A"+Math.abs(width)+" 10 0 0 "+(width<0?1:0)+" 0 -10")+"Z";
}
// Decorative projection, independent of the physical rise/set thresholds.
function project(body:{apparent:number;az:number},kind="sun"){
 const angle=Math.PI/180,alt=body.apparent;
 // Keep a shared elevated sky band, with a narrower horizontal span
 // for the lunar disk. These are visual coordinates, not physical angles.
 const span=kind==="moon"?92:142;
 return {
  x:180-span*Math.sin(body.az*angle)*Math.cos(alt*angle),
  y:40-27*Math.sin(Math.max(0,alt)*angle),
  opacity:smooth((alt+.3)/1.2)
 };
}
export {project,disk,phaseLabel,palette,contrast,smooth}