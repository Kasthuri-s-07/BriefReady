import {randomUUID} from 'node:crypto';
import {maskSource} from './privacy.ts';
import {verifyEvidence} from './evidence.ts';
import {extractRules} from './extract.ts';
import {classify,flagConflicts} from './context.ts';
import {detectDomain,detectGaps,rankQuestions,analyzeRisks} from './gaps.ts';
import type {Candidate,Result,Source} from './types.ts';
export type Provider=(masked:string)=>Promise<Candidate[]>;
export async function analyze(text:string,provider?:Provider,requireAI=false):Promise<Result>{
 const source:Source={id:randomUUID(),text};
 const privacy=maskSource(text);
 let candidates=extractRules(privacy.masked),engine:Result['engine']='rules',notice='Rule-based analysis — AI is not configured. Review the extracted evidence; unfamiliar wording may require manual review.';
 if(provider){
  try{
   const ai=await provider(privacy.masked);if(!ai.length)throw new Error('Empty AI extraction');
   // Keep deterministic coverage of exclusions and conditions, supplement with non-duplicate AI spans.
   const base=candidates.filter(c=>c.category!=='Other'||!ai.some(a=>a.quote.trim()&&c.quote.includes(a.quote)));
   const seen=new Set(base.map(c=>c.quote+'@'+c.start));
   for(const c of ai){
    const ev=verifyEvidence(c,source,privacy.masked);
    const key=c.quote+'@'+ev?.start;
    if(seen.has(key))continue;
    if(ev&&base.some(b=>b.start!==undefined&&b.end!==undefined&&b.start<=ev.start&&b.end>=ev.end&&b.quote!==c.quote&&(/\b(?:do not|don't|without|if|unless|could|may)\b/i.test(b.quote))))continue;
    base.push(c);seen.add(key);
   }
   candidates=base;engine='hybrid';notice='Gemini-assisted extraction + deterministic evidence verification. Exact textual grounding is not a guarantee of semantic correctness.';
  }catch(error){
   if(requireAI)throw new Error('AI analysis is temporarily unavailable. Please retry later.');
   notice='AI analysis was unavailable or invalid. Rule-based fallback was used instead; review the output before committing scope.';
  }
 }else if(requireAI)throw new Error('AI analysis is required but no provider is configured.');
 const requirements=candidates.slice(0,180).map((c,i)=>classify(c,verifyEvidence(c,source,privacy.masked),source,'R-'+(i+1).toString().padStart(2,'0')));
 flagConflicts(requirements);
 const gaps=detectGaps(text,requirements);
 const deliverables=requirements.filter(r=>r.status==='confirmed'&&r.modality!=='Excluded'&&['Feature','Deliverable','Overview'].includes(r.category)).map(r=>({id:'D-'+r.id,text:r.text,done:false,sourceId:r.id}));
 return {id:randomUUID(),source,domain:detectDomain(text),engine,notice,requirements,gaps,questions:rankQuestions(requirements,gaps),risks:analyzeRisks(requirements,gaps),deliverables,rejectedCount:requirements.filter(r=>r.status==='rejected').length,privacy:{count:privacy.count,types:privacy.types},createdAt:new Date().toISOString(),revision:1,history:[]};
}
