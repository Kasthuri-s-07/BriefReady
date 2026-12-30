import type {Dimension,Gap,Question,Requirement} from './types.ts';
type Rule={id:string;dimension:Dimension;title:string;question:string;risk:string;factors:number[];applicable:RegExp|null;established:RegExp;options?:string[]};
const rules:Rule[]=[
 {id:'objective',dimension:'Business',title:'Business objective',question:'What business outcome should the project achieve, and how will success be measured?',risk:'Scope Risk',factors:[5,3,3,3],applicable:null,established:/\b(?:goal|objective|purpose|increase|reduce|improve)\b.{3,}/i},
 {id:'budget',dimension:'Business',title:'Budget',question:'What is the approved budget, including any third-party service costs?',risk:'Budget Risk',factors:[4,4,3,5],applicable:null,established:/(?:₹|\$|INR|USD|Rs\.?|budget\s*(?:is|:|of|under|up to))\s*\d/i},
 {id:'deadline',dimension:'Business',title:'Delivery schedule',question:'What is the exact delivery deadline and are there intermediate milestones?',risk:'Schedule Risk',factors:[5,5,4,3],applicable:null,established:/\b(?:by|before|within|deliver in)\s+(?:\d{1,2}\s+(?:days?|weeks?|months?|hours?)|\d{1,2}(?:st|nd|rd|th)?\s+[A-Za-z]+|[A-Za-z]+\s+\d{1,2}|\d{4}-\d{2}-\d{2})/i},
 {id:'users',dimension:'Stakeholder',title:'Target users and responsibilities',question:'Who will use the product, what roles do they need, and who approves scope and content?',risk:'Stakeholder Risk',factors:[4,3,4,2],applicable:null,established:/\b(?:target users?|intended users?|roles? (?:are|include)|audience (?:is|includes))\b/i},
 {id:'scope',dimension:'Functional',title:'Scope and boundaries',question:'Which features are in the initial release, and which are explicitly out of scope?',risk:'Scope Risk',factors:[5,5,4,4],applicable:null,established:/\b(?:out of scope|initial release (?:includes|will include)|scope (?:is|includes))\b/i},
 {id:'pages',dimension:'Functional',title:'Pages and workflows',question:'Which pages and end-to-end user workflows are required for the initial release?',risk:'Scope Risk',factors:[5,4,5,4],applicable:/website|web app|e[- ]?commerce|online store|portal/i,established:/\b(?:pages? (?:include|are|:)|(?:home|homepage),\s*(?:about|products|contact)|(?:product|home|contact|about) page.{1,80}\b(?:page|checkout))\b/i,options:['Client supplies a page list','Define pages and workflows together','Use an approved existing sitemap']},
 {id:'design',dimension:'Stakeholder',title:'Visual design and accessibility',question:'What brand guidelines, design references and accessibility expectations should the interface follow?',risk:'Stakeholder Risk',factors:[3,3,3,2],applicable:/website|web app|application|e[- ]?commerce|dashboard|app\b/i,established:/\b(?:brand guidelines (?:are|:|provided)|design reference(?:s)? (?:are|:)|WCAG\s*\d)/i},
 {id:'hosting',dimension:'Operational',title:'Hosting and maintenance',question:'Who owns hosting, domain, deployment and post-launch maintenance?',risk:'Technical Risk',factors:[4,3,5,3],applicable:/website|web app|application|e[- ]?commerce|app\b|portal|dashboard|online store/i,established:/\b(?:host(?:ed|ing)? (?:on|by|using)|deploy(?:ed)? (?:to|on)|maintenance (?:by|provided by))\b/i},
 {id:'provider',dimension:'Technical',title:'Payment provider',question:'Which payment gateway, currencies and checkout methods should be supported?',risk:'Technical Risk',factors:[5,4,5,4],applicable:/payments?|checkout|payment gateway/i,established:/\b(?:Stripe|Razorpay|PayPal|Square|PayU|Cashfree)\b/i,options:['Stripe','Razorpay','PayPal','Client will decide']},
 {id:'payment-security',dimension:'Regulatory',title:'Payment security responsibilities',question:'Will checkout be hosted by the payment provider, and who will verify applicable payment security obligations?',risk:'Compliance Risk',factors:[5,4,5,4],applicable:/payments?|checkout|payment gateway/i,established:/\b(?:hosted checkout|PCI DSS|payment security (?:is|by))\b/i},
 {id:'data-privacy',dimension:'Regulatory',title:'Personal data and privacy',question:'What personal data will be collected, and what privacy, retention and consent requirements apply?',risk:'Compliance Risk',factors:[4,3,5,4],applicable:/login|registration|accounts?|customer data|personal data|payments?|contact form/i,established:/\b(?:retention (?:period|is)|privacy policy (?:provided|by)|GDPR|consent (?:required|flow))\b/i},
 {id:'performance',dimension:'Technical',title:'Performance and reliability',question:'What page-load, expected traffic and availability targets should the system meet?',risk:'Technical Risk',factors:[3,3,4,3],applicable:/website|web app|application|e[- ]?commerce|app\b|dashboard|online store/i,established:/\b(?:\d+\s*(?:ms|seconds?)\s*(?:load|response)|\d+\s*(?:concurrent users|requests per second)|\d+(?:\.\d+)?%\s*(?:uptime|availability))\b/i},
 {id:'content',dimension:'Stakeholder',title:'Content ownership',question:'Who will provide and approve copy, images, product details and other assets?',risk:'Stakeholder Risk',factors:[4,4,3,2],applicable:/website|e[- ]?commerce|online store|content/i,established:/\b(?:will|must)\s+(?:provide|supply|send)\b.{0,40}\b(?:copy|content|text|images|assets)\b/i},
 {id:'acceptance',dimension:'Process',title:'Acceptance criteria',question:'What measurable conditions or tests must pass before the client accepts the project?',risk:'Acceptance Risk',factors:[5,4,4,4],applicable:null,established:/\b(?:accepted when|acceptance criteria\s*(?::|are|include)|complete when|definition of done\s*(?:is|:)|must pass)\b/i},
 {id:'change',dimension:'Process',title:'Revision and approval process',question:'How many revision rounds are included, and how will new features or changes be approved?',risk:'Change Risk',factors:[4,4,3,4],applicable:null,established:/\b(?:\d+\s+(?:rounds? of )?revisions?|change requests? (?:must|will|are))\b/i},
];
export function detectDomain(source:string){return /e[- ]?commerce|online store|shopping cart|product catalog/i.test(source)?'E-commerce':/website|web app|portal/i.test(source)?'Website':'General software'}
export function detectGaps(source:string,requirements:Requirement[]):Gap[]{
 const stated=requirements.filter(r=>r.status==='confirmed'&&r.modality!=='Excluded').map(r=>r.evidence?.quote||r.text).join('\n');
 const active=requirements.filter(r=>r.status!=='rejected'&&r.modality!=='Excluded').map(r=>r.evidence?.quote||r.text).join(' ');
 return rules.filter(r=>(!r.applicable||r.applicable.test(active||source))&&!r.established.test(stated)&&
  !(r.id==='deadline'&&requirements.some(x=>x.status==='unclear'&&x.category==='Timeline'))&&
  !(r.id==='design'&&requirements.some(x=>x.status==='unclear'&&x.category==='Design'))).map(({applicable,established,...r})=>r);
}
export function rankQuestions(requirements:Requirement[],gaps:Gap[]):Question[]{
 const inputs:{id:string;question:string;factors:number[];options?:string[]}[]=[...requirements.filter(r=>r.status==='unclear'&&!r.resolved).map(r=>({id:r.id,question:r.question||'What should be clarified about '+r.text+'?',factors:r.category==='Timeline'?[5,5,4,3]:r.category==='Design'?[3,3,2,2]:r.reason.includes('conflict')?[5,5,5,4]:[4,3,4,3]})),...gaps.filter(g=>!g.answer).map(g=>({id:g.id,question:g.question,factors:g.factors,options:g.options}))];
 const seen=new Set<string>();
 return inputs.map(i=>{
  const score=Math.round(i.factors.reduce((total,v,j)=>total+v*[.4,.25,.2,.15][j],0)*100)/100;
  return {id:'q-'+i.id,targetId:i.id,text:i.question,score,priority:(score>=4?'Critical':score>=3?'High':'Medium') as Question['priority'],factors:i.factors,options:i.options};
 }).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).filter(q=>{const key=q.text.toLowerCase();if(seen.has(key))return false;seen.add(key);return true});
}
export function analyzeRisks(requirements:Requirement[],gaps:Gap[]){
 const grouped=new Map<string,string[]>();
 for(const g of gaps.filter(g=>!g.answer)){grouped.set(g.risk,[...(grouped.get(g.risk)||[]),g.title]);}
 for(const r of requirements.filter(r=>r.status==='unclear'&&!r.resolved)){
  const risk=r.reason.toLowerCase().includes('conflict')?'Change Risk':r.category==='Timeline'?'Schedule Risk':r.category==='Design'?'Stakeholder Risk':'Scope Risk';
  grouped.set(risk,[...(grouped.get(risk)||[]),r.text]);
 }
 return [...grouped].map(([name,items])=>({name,level:items.length>=2?'High':'Review',detail:items.join('; ')}));
}
