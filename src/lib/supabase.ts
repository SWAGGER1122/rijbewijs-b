import { createClient } from '@supabase/supabase-js'

const url = 'https://kypnouqcsrsbfcplgzxq.supabase.co'
// publishable key — safe for the browser; access is protected by row level security
const key = 'sb_publishable_iyMnKZQ2S-iG6wEtmxpEhw_vMUlQY5s'

export const supabase = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
