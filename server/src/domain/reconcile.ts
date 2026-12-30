import {flagConflicts} from './context.ts';
import {analyzeRisks,rankQuestions} from './gaps.ts';
import type {Result,Requirement} from './types.ts';
export function refreshDerived(r:Result):Result{
 const ranked=rankQuestions(r.requirements,r.gaps);
 const recorded=r.questions.filter(q=>q.answer);
 return {...r,questions:[...ranked.filter(q=>!recorded.some(x=>x.id===q.id)),...recorded],risks:analyzeRisks(r.requirements,r.gaps),rejectedCount:r.requirements.filter(x=>x.status==='rejected').length};
}
const words=(s:string)=>new Set(s.toLowerCase().match(/[a-z]{4,}/g)?.filter(w=>!['with','must','should','need','will','this','that','before','after','customer','provide'].includes(w))||[]);
export function replyProposals(prior:Result,reply:Result){
 return reply.requirements.filter(r=>r.status!=='rejected').map(r=>{
  const wordsR=words(r.text);
  const related=prior.requirements.filter(p=>p.status!=='rejected'&&[...words(p.text)].some(w=>wordsR.has(w))&&(p.category===r.category||p.modality==='Excluded'||r.modality==='Excluded'));
  const conflict=related.filter(p=>(p.modality==='Excluded')!==(r.modality==='Excluded'));
  const clones=[...prior.requirements.map(x=>({...x})),{...r,id:'reply-temp'}];flagConflicts(clones);
  const detected=clones.find(x=>x.id==='reply-temp')?.reason.toLowerCase().includes('conflict');
  const gapIds=prior.gaps.filter(g=>!g.answer&&(
    (g.id==='budget'&&r.category==='Budget')||(g.id==='deadline'&&r.category==='Timeline')||(g.id==='design'&&r.category==='Design')||(g.id==='acceptance'&&r.category==='Acceptance')||
    (g.id==='provider'&&/\b(?:stripe|razorpay|paypal|square|payu|cashfree)\b/i.test(r.text))||
    (g.id==='hosting'&&/\b(?:hosting|deploy|vercel|render|aws)\b/i.test(r.text))
  )).map(g=>g.id);
  return {requirement:r,related:related.map(x=>x.id),gapIds,possibleConflict:!!conflict.length||!!detected};
 });
}
export function mergeReply(prior:Result,reply:Result,selectedIds:string[],resolveGapIds:string[]):Result{
 const approved=replyProposals(prior,reply).filter(p=>selectedIds.includes(p.requirement.id));
 if(!approved.length)return prior;
 const existing=prior.requirements.map(x=>({...x}));
 const additions:Requirement[]=approved.map((p,i)=>{
  const r=p.requirement;
  return {...r,id:'R-'+(existing.length+i+1).toString().padStart(2,'0'),provenance:'user',status:p.possibleConflict?'unclear':r.status,reason:p.possibleConflict?'Potential conflict with earlier requirements; reviewer must resolve before commitment.':'Client reply reviewed and approved. Source evidence retained.',question:p.possibleConflict?'Which requirement should apply after the client reply?':r.question};
 });
 for(const p of approved.filter(x=>x.possibleConflict))for(const r of existing.filter(x=>p.related.includes(x.id))){r.status='unclear';r.reason='Potential conflict with an approved client reply.';r.question='Which statement should be retained or changed?';}
 const requirements=[...existing,...additions];flagConflicts(requirements);
 const gaps=prior.gaps.map(g=>{
  const p=approved.find(x=>x.gapIds.includes(g.id)&&x.requirement.status==='confirmed'&&!x.possibleConflict&&resolveGapIds.includes(g.id));
  return p?{...g,answer:p.requirement.text}:g;
 });
 const deliverables=prior.deliverables.filter(d=>requirements.find(r=>r.id===d.sourceId)?.status!=='unclear');
 for(const r of additions.filter(x=>x.status==='confirmed'&&x.modality!=='Excluded'&&['Overview','Feature','Deliverable'].includes(x.category)))deliverables.push({id:'D-'+r.id,text:r.text,done:false,sourceId:r.id,edited:true});
 return refreshDerived({...prior,requirements,gaps,deliverables,history:[...(prior.history||[]),reply.source],revision:prior.revision+1});
}
