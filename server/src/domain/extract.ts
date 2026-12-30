import type {Candidate,Category} from './types.ts';
const known:[Category,RegExp][]=[
 ['Overview',/\b(?:e[- ]?commerce (?:website|platform|app|store)|online store|portfolio (?:website|site)|(?:business|restaurant|school|company|booking) (?:website|app|portal)|(?:mobile|web) application|website|web app|dashboard|software|application)\b/gi],
 ['Feature',/\b(?:customer login|user (?:login|registration|authentication)|(?:online|card|digital) payments?|payment gateway|order tracking|shopping cart|product catalog(?:ue)?|admin (?:dashboard|panel)|search(?: functionality)?|contact form|booking(?: system)?|analytics|notifications?|email alerts?|multiple users|guest checkout|checkout|customer accounts?|inventory management|responsive design|multilingual support|dark mode|offline access|two-factor authentication|reports?|product filtering)\b/gi],
 ['Design',/\b(?:modern|simple|beautiful|professional|user-friendly|intuitive|clean|attractive|minimalist)\b/gi],
 ['Timeline',/\b(?:as soon as possible|ASAP|soon|urgent(?:ly)?|(?:by|before|within|deliver in)\s+(?:\d{1,2}\s+(?:days?|weeks?|months?|hours?)|\d{1,2}(?:st|nd|rd|th)?\s+[A-Za-z]+(?:\s+\d{4})?|[A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?|\d{4}-\d{2}-\d{2}))\b/gi],
 ['Budget',/(?:\b(?:budget|cost|price)\s*(?:is|of|:|under|up to|around)?\s*)?(?:₹|\$|INR\s*|USD\s*|Rs\.?\s*)\d[\d,.]*(?:\s*(?:k|lakh|million))?/gi],
 ['Technical',/\b(?:fast|secure|scalable|reliable|high performance|React|Node\.js|MongoDB|WordPress|Shopify|AWS|Vercel|Render|HTTPS|SSL|Stripe|PayPal|Razorpay|GDPR)\b/gi]
];
export function extractRules(text:string):Candidate[]{
 const candidates:Candidate[]=[];
 const add=(quote:string,category:Category,start:number,ambiguity?:string,question?:string)=>{
  if(!quote.trim()||candidates.some(c=>c.start===start&&c.quote===quote))return;
  candidates.push({quote,category,start,end:start+quote.length,ambiguity,question});
 };
 // Sentence-like spans, retaining exact offsets and never paraphrasing.
 const clauses=[...text.matchAll(/[^.!?;\n]+(?:[.!?;]|$)/g)];
 for(const match of clauses){
  const raw=match[0];const clause=raw.trim();const start=match.index!+raw.indexOf(clause);
  if(!clause)continue;
  const responsibility=/\b(?:we|I|client|customer|you|our team)\s+(?:will|must|shall|can)\s+(?:provide|supply|send|approve|maintain|manage|write)\b/i.test(clause);
  const guestPurchase=/\b(?:purchase|purchasing|buy|checkout)\b.*\bwithout (?:registering|registration|an account|logging in)\b/i.test(clause);
  const exclusion=!guestPurchase&&/\b(?:do not need|don't need|does not need|must not|should not|no need for|exclude|without (?:any )?|not required|no (?:login|payment|tracking))\b/i.test(clause);
  const conditional=/\b(?:if|unless|depending on|provided that|only when|might|maybe|may|could|optional)\b/i.test(clause);
  if(responsibility||exclusion||conditional||guestPurchase){
   add(clause,responsibility?'Responsibility':exclusion?'Exclusion':'Feature',start,
      conditional?'The commitment depends on an unresolved condition or preference.':undefined);
   continue;
  }
  let found=false;
  for(const [category,re] of known){
   let lastEnd=-1;
   for(const m of clause.matchAll(re)){
    if(m.index!<lastEnd)continue;
    // Preserve the larger compound item if another detector already extracted it.
    if(candidates.some(c=>c.start!==undefined&&c.start<=start+m.index!&&c.end!>=start+m.index!+m[0].length))continue;
    add(m[0],category,start+m.index!);lastEnd=m.index!+m[0].length;found=true;
   }
  }
  if(/\b(?:success|acceptance|complete when|definition of done|must pass)\b/i.test(clause)){add(clause,'Acceptance',start);found=true;}
  if(/\b(?:register|sign up|log in)\b.*\b(?:before|to)\b.*\b(?:purchas(?:e|ing)|checkout|buy(?:ing)?)\b/i.test(clause)){add(clause,'Feature',start);found=true;}
  if(!found&&/\b(?:goal|objective|purpose)\b/i.test(clause)){add(clause,'Objective',start);found=true;}
  if(!found&&/\b(?:target users?|intended users?|audience|roles?)\b/i.test(clause)){add(clause,'Constraint',start);found=true;}
  if(!found&&/\b(?:must|shall|required)\b/i.test(clause)&&!/\b(?:not|no|should|maybe|may)\b/i.test(clause)){add(clause,'Feature',start);found=true;}
  if(!found)add(clause,'Other',start,'This statement needs human interpretation before it can be treated as a commitment.','What specific requirements or decisions does this statement establish?');
 }
 return candidates;
}
