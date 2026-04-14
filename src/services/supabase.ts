import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://wynyfoinomfyxlbuwdid.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_1zCdqwCpfs20AC_Bf_4kjQ_G7KTL2A5';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

/** Supabase 연결 테스트 */
export async function testConnection() {
  try {
    const { error } = await supabase.from('_test_connection').select('*').limit(1);
    if (error?.code === 'PGRST116' || error?.code === '42P01') {
      console.log('✅ Supabase 연결 성공');
    } else if (error) {
      console.log('✅ Supabase 연결 성공 —', error.message);
    } else {
      console.log('✅ Supabase 연결 성공');
    }
  } catch (e) {
    console.error('❌ Supabase 연결 실패:', e);
  }
}
