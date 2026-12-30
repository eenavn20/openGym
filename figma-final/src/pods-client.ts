import {createClient,type SupabaseClient} from '@supabase/supabase-js'
import {type PodCloudConfig} from './pods-data'

let cached:{url:string;key:string;client:SupabaseClient}|null=null
/** Share the same persisted auth session and refresh lifecycle between Pod UI
 * and foreground syncing to avoid duplicate Supabase GoTrue clients.
 */
export function getPodClient(config:PodCloudConfig):SupabaseClient {
 if(cached&&cached.url===config.url&&cached.key===config.key)return cached.client
 const client=createClient(config.url,config.key,{
  auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,
   storageKey:'jacked-pods-'+config.url.split('//')[1]}
 })
 cached={url:config.url,key:config.key,client}
 return client
}
