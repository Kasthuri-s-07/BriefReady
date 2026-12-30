import type {Result,Requirement} from '../../server/src/domain/types.ts';
export function generateBrief(r:Result){
 const confirmed=r.requirements.filter(x=>x.status==='confirmed');
 const section=(categories:string[])=>{const items=confirmed.filter(x=>categories.includes(x.category));return items.length?items.map(x=>'- '+x.text+(x.provenance==='user'?' [User-approved / edited]':x.evidence?' [Source: '+x.id+']':'')).join('\n'):'To be confirmed.';};
 const quote=(x:Requirement)=>x.evidence?'\n  Evidence: “'+x.evidence.quote+'” (source '+x.evidence.sourceId+', '+x.evidence.start+'–'+x.evidence.end+')':'';
 return [
  '# Project brief', 'Domain: '+r.domain, 'Revision: '+r.revision,
  '## Original client request\n> '+r.source.text.replace(/\n/g,'\n> '),
  ...(r.history||[]).map((s,i)=>'## Client reply '+(i+1)+'\n> '+s.text.replace(/\n/g,'\n> ')),
  '## Project overview\n'+section(['Overview']),
  '## Business objectives\n'+section(['Objective']),
  '## Confirmed scope and functional requirements\n'+section(['Feature','Deliverable']),
  '## Non-functional requirements and technical constraints\n'+section(['Design','Technical','Constraint']),
  '## Client / stakeholder responsibilities\n'+section(['Responsibility']),
  '## Timeline\n'+section(['Timeline']),
  '## Budget\n'+section(['Budget']),
  '## Acceptance criteria\n'+section(['Acceptance']),
  '## Explicit exclusions\n'+section(['Exclusion']),
  '## Other established requirements\n'+section(['Other']),
  '## Deliverables checklist\n'+(r.deliverables.map(d=>'- ['+(d.done?'x':' ')+'] '+d.text+(d.edited?' [User-edited]':'')).join('\n')||'To be confirmed.'),
  '## Confirmed requirement evidence\n'+(confirmed.map(x=>'- '+x.id+' '+x.text+quote(x)).join('\n')||'None.'),
  '## Unclear requirements — to be confirmed\n'+(r.requirements.filter(x=>x.status==='unclear').map(x=>'- '+x.text+' — '+x.reason+quote(x)).join('\n')||'None detected.'),
  '## Missing decisions — to be confirmed\n'+(r.gaps.filter(g=>!g.answer).map(g=>'- '+g.title+': '+g.question).join('\n')||'None detected.'),
  '## User-approved decisions\n'+(r.gaps.filter(g=>g.answer).map(g=>'- '+g.title+': '+g.answer+' [User-provided]').join('\n')||'None.'),
  '## Questions for the client\n'+(r.questions.filter(q=>!q.answer&&!r.gaps.find(g=>g.id===q.targetId&&g.answer)).map(q=>'- ['+q.priority+' • '+q.score.toFixed(2)+'] '+q.text).join('\n')||'None pending.'),
  '## Advisory scope risks\n'+(r.risks.map(x=>'- '+x.name+': '+x.detail).join('\n')||'None detected.'),
  'Review note: '+r.notice
 ].join('\n\n');
}
