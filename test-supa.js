const { createClient } = require('@supabase/supabase-js');
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const c = createClient(url, key);
c.from('roles').select('*').limit(3).then(r => {
  console.log(JSON.stringify(r, null, 2));
});
