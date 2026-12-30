import type {Result} from '../../server/src/domain/types.ts';
const API=(import.meta.env.VITE_API_URL||'/api').replace(/\/$/,'');
export type User={id:string;name:string;email:string};
export type SavedSummary={id:string;domain:string;title:string;revision:number;updatedAt:string};
export class ApiError extends Error{status:number;constructor(message:string,status:number){super(message);this.status=status;}}
export async function request<T>(path:string,method='GET',body?:unknown):Promise<T>{
 const res=await fetch(API+path,{method,credentials:'include',headers:body!==undefined?{'Content-Type':'application/json'}:{},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(50000)});
 const data=await res.json().catch(()=>({error:'The server returned an unexpected response.'}));if(!res.ok)throw new ApiError(data.error||'Request failed.',res.status);return data as T;
}
export const analyze=(text:string)=>request<Result>('/analyze','POST',{text});
export const privacy=(text:string)=>request<{masked:string;count:number;types:string[]}>('/privacy','POST',{text});
