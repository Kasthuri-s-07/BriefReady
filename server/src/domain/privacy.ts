const patterns: [string,RegExp][]=[
 ['Email',/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi],
 ['Phone',/(?<!\w)(?:\+\d{1,3}[ -]?)?(?:\d[ -]?){9,12}\d(?!\w)/g],
 ['Credential',/\b(?:api[_ -]?key|password|secret|token)\s*[:=]\s*[^\s,;]+/gi],
 ['Card-like number',/\b(?:\d[ -]?){13,19}\b/g]
];
export function maskSource(text:string){
 const spans:{start:number;end:number;type:string}[]=[];
 for(const [type,pattern] of patterns) for(const m of text.matchAll(pattern)){
  const start=m.index!,end=start+m[0].length;
  if(!spans.some(s=>start<s.end&&end>s.start))spans.push({start,end,type});
 }
 const masked=text.split('');
 for(const {start,end} of spans)for(let i=start;i<end;i++)if(!/\s/.test(text[i]))masked[i]='*';
 return {masked:masked.join(''),count:spans.length,types:[...new Set(spans.map(s=>s.type))],spans};
}
