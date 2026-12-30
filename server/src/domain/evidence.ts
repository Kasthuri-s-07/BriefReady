import type {Candidate,Evidence,Source} from './types.ts';
export function verifyEvidence(candidate:Candidate, source:Source, masked:string):Evidence|undefined{
 const q=candidate.quote;
 if(!q||!q.trim()||q.length>masked.length)return;
 let start=candidate.start;
 if(start!==undefined){
  if(!Number.isInteger(start)||start<0||masked.slice(start,start+q.length)!==q||(candidate.end!==undefined&&candidate.end!==start+q.length))return;
 }else{
  start=masked.indexOf(q);
  if(start<0||masked.indexOf(q,start+1)>=0)return;
 }
 return {sourceId:source.id,quote:source.text.slice(start,start+q.length),start,end:start+q.length};
}
