const { createClient } = require('@supabase/supabase-js');
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const c = createClient(url, key);

async function main() {
  const { data, error } = await c.rpc('exec_sql', { sql: "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name;" });
  console.log({error});
  console.log(data);
}
main();
