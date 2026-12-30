import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import {z} from 'zod';
import {analyze} from './domain/analyze.ts';
import {maskSource} from './domain/privacy.ts';
import {makeGemini} from './infrastructure/gemini.ts';
import {mongoRepository,hashToken,type Repository} from './infrastructure/repository.ts';
import {clearSession,dummyHash,getToken,hashPassword,issueSession,loginSchema,publicAccount,registerSchema,requireAccount,verifyPassword} from './infrastructure/auth.ts';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const sourceSchema=z.object({text:z.string().min(12).max(12000).refine(s=>s.trim().length>=12,'Enter at least 12 non-whitespace characters.')}).strict();
const saveSchema=z.object({id:z.string(),source:z.object({id:z.string(),text:z.string().max(12000)}),requirements:z.array(z.object({id:z.string(),text:z.string().max(3000),category:z.string(),status:z.enum(['confirmed','unclear','rejected']),modality:z.string(),reason:z.string(),provenance:z.enum(['source','user'])}).passthrough()).max(180),gaps:z.array(z.object({id:z.string(),title:z.string()}).passthrough()).max(100),questions:z.array(z.object({id:z.string(),text:z.string()}).passthrough()).max(200),deliverables:z.array(z.object({id:z.string(),text:z.string(),done:z.boolean()}).passthrough()).max(180),domain:z.string(),engine:z.enum(['rules','hybrid']),notice:z.string(),risks:z.array(z.unknown()).max(50),rejectedCount:z.number(),privacy:z.object({count:z.number(),types:z.array(z.string())}),createdAt:z.string(),revision:z.number(),history:z.array(z.unknown()).max(30).optional(),customBrief:z.string().max(60000).nullable().optional()}).passthrough();
export function createApp(repo:Repository=mongoRepository){
 const app=express();app.disable('x-powered-by');app.set('trust proxy',1);
 const allowed=(process.env.CLIENT_ORIGINS||'http://localhost:5173,http://127.0.0.1:5173').split(',').map(s=>s.trim().replace(/\/$/,''));
 app.use(helmet());app.use(cors({origin(origin,cb){cb(null,!origin||allowed.includes(origin));},methods:['GET','POST','PUT','DELETE','OPTIONS'],allowedHeaders:['Content-Type'],credentials:true}));
 app.use(express.json({limit:'256kb'}));
 // SameSite cookies plus explicit Origin checks for browser mutations. No wildcard credentials.
 app.use('/api',(req,res,next)=>{
  const origin=req.get('Origin');
  if(!['GET','HEAD','OPTIONS'].includes(req.method)&&origin&&!allowed.includes(origin)&&origin!==req.protocol+'://'+req.get('host'))return res.status(403).json({error:'Request origin is not allowed.'});
  res.setHeader('Cache-Control','no-store');next();
 });
 app.use('/api',rateLimit({windowMs:60000,limit:50,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'Too many requests. Please wait a minute.'}}));
 const provider=process.env.GEMINI_API_KEY?makeGemini(process.env.GEMINI_API_KEY,process.env.GEMINI_MODEL||'gemini-2.5-flash'):undefined;
 let analyzing=0;
 app.get('/api/health',(_req,res)=>res.json({status:'ok',aiConfigured:!!provider,storageReady:repo.ready()}));
 app.post('/api/privacy',(req,res)=>{const parsed=sourceSchema.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:'Enter between 12 and 12,000 characters.'});res.json(maskSource(parsed.data.text));});
 app.post('/api/analyze',rateLimit({windowMs:60000,limit:8,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'Analysis limit reached. Please wait a minute.'}}),async(req,res)=>{
  const parsed=sourceSchema.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:'Enter between 12 and 12,000 characters.'});
  if(analyzing>=8)return res.status(503).json({error:'Analysis is busy. Please try again shortly.'});
  analyzing++;
  try{const result=await analyze(parsed.data.text,provider,process.env.REQUIRE_AI==='true');res.json(result);}
  catch{res.status(503).json({error:'Analysis is temporarily unavailable. Please retry.'});}
  finally{analyzing--;}
 });
 const authLimit=rateLimit({windowMs:15*60000,limit:25,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'Too many authentication attempts. Try again later.'}});
 const auth=requireAccount(repo);
 app.post('/api/auth/register',authLimit,async(req,res)=>{
  if(!repo.ready())return res.status(503).json({error:'MongoDB account storage is not connected.'});
  const p=registerSchema.safeParse(req.body);if(!p.success)return res.status(400).json({error:'Enter a valid name, email and password (10–128 characters).'});
  const {name,email,password}=p.data;
  let user;
  try{user=await repo.createUser(name,email,await hashPassword(password));}
  catch(e:any){if(e?.code===11000)return res.status(409).json({error:'An account already exists for that email. Sign in instead.'});throw e;}
  await issueSession(repo,req,res,user.id);res.status(201).json({user:publicAccount(user)});
 });
 app.post('/api/auth/login',authLimit,async(req,res)=>{
  if(!repo.ready())return res.status(503).json({error:'MongoDB account storage is not connected.'});
  const p=loginSchema.safeParse(req.body);if(!p.success)return res.status(400).json({error:'Enter a valid email and password.'});
  const user=await repo.findUser(p.data.email);const valid=await verifyPassword(p.data.password,user?.passwordHash??dummyHash);
  if(!user||!valid)return res.status(401).json({error:'Invalid email or password.'});
  await issueSession(repo,req,res,user.id);res.json({user:publicAccount(user)});
 });
 app.get('/api/auth/me',auth,(_req,res)=>res.json({user:res.locals.account}));
 app.post('/api/auth/logout',async(req,res)=>{const token=getToken(req);if(token){if(!repo.ready())return res.status(503).json({error:'Unable to revoke the session. Please retry.'});await repo.deleteSession(hashToken(token));}clearSession(res);res.json({ok:true});});
 app.get('/api/briefs',auth,async(_req,res)=>res.json({briefs:await repo.listBriefs(res.locals.account.id)}));
 app.post('/api/briefs',auth,async(req,res)=>{const p=saveSchema.safeParse(req.body);if(!p.success)return res.status(400).json({error:'Invalid brief data.'});const id=await repo.createBrief(res.locals.account.id,p.data as any);res.status(201).json({id});});
 app.get('/api/briefs/:id',auth,async(req,res)=>{const b=await repo.loadBrief(res.locals.account.id,req.params.id);if(!b)return res.status(404).json({error:'Saved brief not found.'});res.json(b);});
 app.put('/api/briefs/:id',auth,async(req,res)=>{const p=saveSchema.safeParse(req.body);if(!p.success)return res.status(400).json({error:'Invalid brief data.'});if(!await repo.updateBrief(res.locals.account.id,req.params.id,p.data as any))return res.status(404).json({error:'Saved brief not found.'});res.json({ok:true});});
 app.delete('/api/briefs/:id',auth,async(req,res)=>{if(!await repo.deleteBrief(res.locals.account.id,req.params.id))return res.status(404).json({error:'Saved brief not found.'});res.json({ok:true});});
 // Serve the built app on the same origin in production to avoid cross-site cookie blocking.
 const dist=fileURLToPath(new URL('../../client/dist/',import.meta.url));
 app.use('/api',(_req,res)=>res.status(404).json({error:'Endpoint not found.'}));
 if(existsSync(dist+'index.html')){app.use(express.static(dist));app.get('/{*path}',(_req,res)=>res.sendFile(dist+'index.html'));}
 app.use((_req,res)=>res.status(404).json({error:'Endpoint not found.'}));
 app.use((err:any,_req:any,res:any,_next:any)=>{res.status(err.type==='entity.too.large'?413:err instanceof SyntaxError?400:500).json({error:err.type==='entity.too.large'?'Request is too large.':err instanceof SyntaxError?'Invalid JSON.':'An unexpected error occurred.'});});
 return app;
}
