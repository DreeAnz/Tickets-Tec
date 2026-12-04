const {Client}=require('pg');
const c=new Client({connectionString:process.env.DIRECT_URL});
c.connect().then(()=>{
  console.log('connected');
  return c.end();
}).catch(e=>{
  console.error('err');
  console.error(e.message);
});
