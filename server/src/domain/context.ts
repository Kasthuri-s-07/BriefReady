import type {Candidate,Evidence,Requirement,Source} from './types.ts';
const vague=/\b(?:modern|simple|beautiful|professional|user-friendly|intuitive|clean|attractive|minimalist|fast|secure|scalable|reliable|high performance|asap|as soon as possible|soon|urgent(?:ly)?|multiple users|easy|etc|appropriate|flexible|reasonable|around)\b/i;
export function classify(c:Candidate,evidence:Evidence|undefined,source:Source,id:string):Requirement{
 const base={id,text:evidence?.quote??c.quote,category:c.category,provenance:'source' as const};
 if(!evidence)return {...base,status:'rejected',modality:'unverified',reason:'Exact, uniquely located source evidence could not be verified.'};
 const quote=evidence.quote;
 const left=source.text.slice(0,evidence.start);
 const right=source.text.slice(evidence.end);
 const before=left.split(/[.!?;\n]/).at(-1)??'';
 const after=/[.!?;]$/.test(quote.trim())?'':right.split(/[.!?;\n]/)[0]??'';
 const segment=before+quote+after;
 const local=before.split(/\b(?:but|however|and|also)\b|,/i).at(-1)!+quote+after.split(/\b(?:but|however|and|also)\b|,/i)[0];
 const guestPurchase=/\b(?:purchase|purchasing|buy|checkout)\b.*\bwithout (?:registering|registration|an account|logging in)\b/i.test(quote);
 const excluded=!guestPurchase&&(/\b(?:do not|don't|does not|doesn't|must not|should not|no need|exclude|not required|without|never|no (?:login|payment|tracking))\b/i.test(quote)||/\b(?:do not need|don't need|must not|exclude|no need for|without)\b/i.test(local));
 const conditional=/\b(?:if|unless|depending on|provided that|only when|maybe|might|could|may|optional)\b/i.test(segment);
 const preferred=/\b(?:prefer(?:ably)?|should|nice to have|ideally|would like)\b/i.test(segment);
 const ambiguity=vague.test(quote);
 const hypothetical=/\b(?:consider|explore|not sure|perhaps|whether|what if|can we)\b/i.test(segment)||quote.trim().endsWith('?')||right.trimStart().startsWith('?');
 const broadNegation=!guestPurchase&&/\b(?:not|never|without|exclude|no need|don't|doesn't)\b/i.test(segment)&&!excluded;
 let modality=excluded?'Excluded':conditional?'Conditional':preferred?'Preferred':/\b(?:must|shall|required|need|want)\b/i.test(segment)?'Mandatory':'Stated';
 let reason= c.ambiguity|| (ambiguity?'Subjective or insufficiently measurable wording.':conditional?'An unresolved condition or optional commitment.':preferred?'A preference needs agreement before inclusion in scope.':hypothetical?'An exploratory or interrogative statement is not a commitment.':broadNegation?'Negation appears in the surrounding context; check its scope.':'');
 if(c.category==='Exclusion'&&!excluded&&!guestPurchase)reason||='Exclusion classification needs human review.';
 const status=reason?'unclear':'confirmed';
 const category=guestPurchase?'Feature':excluded&&c.category!=='Responsibility'?'Exclusion':c.category;
 const question=c.question||(category==='Design'?'What design references, brand guidelines or measurable design criteria should we follow?':category==='Timeline'?'What is the exact delivery date and which milestones are required?':ambiguity&&/multiple users/i.test(quote)?'Which user roles and access permissions are required, and is simultaneous access expected?':conditional?'Under which conditions should this be included, and who will approve it?':reason?`What precisely does “${quote.length>100?quote.slice(0,97)+'…':quote}” mean for project scope?`:undefined);
 return {...base,category,status,modality,evidence,reason:reason||'Exact source evidence found; no supported rule flagged unresolved wording.',question};
}
export function flagConflicts(requirements:Requirement[]){
 const pairs:[RegExp,RegExp,string][]=[
 [/\b(?:must|required|require|need|register|registration)\b.*\b(?:before|to)\b.*\b(?:purchas(?:e|ing)|buy(?:ing)?|checkout)\b/i,/\b(?:without (?:registering|registration|an account|logging in)|guest checkout|no registration)\b/i,'Registration requirement conflicts with a guest purchase option.'],
 [/\b(?:online payments?|payment gateway)\b/i,/\b(?:no|without|do not need|don't need|exclude|must not support)\s+(?:online )?payments?\b/i,'Payment inclusion and exclusion may conflict.'],
 [/\border tracking\b/i,/\b(?:no|without|do not need|don't need|exclude|must not support)\s+order tracking\b/i,'Order tracking inclusion and exclusion may conflict.']
 ];
 for(const [yes,no,reason] of pairs){
  const positive=requirements.filter(r=>r.evidence&&r.modality!=='Excluded'&&yes.test(r.text)&&!no.test(r.text));
  const negative=requirements.filter(r=>r.evidence&&no.test(r.text));
  if(positive.length&&negative.length)for(const r of [...positive,...negative]){r.status='unclear';r.reason=reason;r.question='Which of these conflicting expectations is the intended requirement?';}
 }
}
