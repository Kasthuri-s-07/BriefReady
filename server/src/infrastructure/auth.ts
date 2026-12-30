import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import type {Request,Response,NextFunction} from 'express';
import {z} from 'zod';
import {hashToken,newToken,type Repository,type Account,type PublicAccount} from './repository.ts';
const derive=promisify(scrypt);
const N=32768, r=8, p=1;
const options={N,r,p,maxmem:64*1024*1024};
const ttl=7*24*60*60*1000;
const cookieName='briefready_session';
const email=z.string().trim().toLowerCase().email().max(254);
const password=z.string().min(10).max(128);
export const registerSchema=z.object({name:z.string().trim().min(2).max(80),email,password}).strict();
export const loginSchema=z.object({email,password:z.string().min(1).max(128)}).strict();
export const publicAccount=(u:Account):PublicAccount=>({id:u.id,name:u.name,email:u.email});
export async function hashPassword(value:string){const salt=randomBytes(16).toString('hex');const key=await derive(value,salt,64,options) as Buffer;return 'scrypt-v1$'+salt+'$'+key.toString('hex');}
export async function verifyPassword(value:string,encoded:string){const [version,salt,key]=encoded.split('$');if(version!=='scrypt-v1'||!salt||!/^[a-f0-9]{128}$/.test(key||''))return false;const candidate=await derive(value,salt,64,options) as Buffer;return timingSafeEqual(candidate,Buffer.from(key,'hex'));}
// Valid-format dummy hash ensures unknown-account login still performs the same KDF.
export const dummyHash='scrypt-v1$00000000000000000000000000000000$'+'0'.repeat(128);
export function getToken(req:Request){const cookie=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='));const t=cookie?.slice(cookieName.length+1);return t&&/^[a-f0-9]{64}$/.test(t)?t:null;}
const cookieOptions=()=>({httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/api'});
export async function issueSession(repo:Repository,req:Request,res:Response,userId:string){
 const previous=getToken(req);if(previous)await repo.deleteSession(hashToken(previous));
 const token=newToken();await repo.createSession(userId,hashToken(token),new Date(Date.now()+ttl));res.cookie(cookieName,token,{...cookieOptions(),maxAge:ttl});
}
export const clearSession=(res:Response)=>res.clearCookie(cookieName,cookieOptions());
export const requireAccount=(repo:Repository)=>async(req:Request,res:Response,next:NextFunction)=>{
 if(!repo.ready())return res.status(503).json({error:'Account storage is unavailable. Please try again later.'});
 const token=getToken(req);const user=token?await repo.sessionUser(hashToken(token)):null;
 if(!user)return res.status(401).json({error:'Please sign in to access saved briefs.'});
 res.locals.account=publicAccount(user);next();
};
