import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {test} from 'node:test'

const appSecret='synthetic-app-secret-for-test-only-0123456789'
const providerOrigin='https://coaching-example.onrender.com'
const config={
 DEPLOYMENT:'render',MODE:'live',MAIL_TRANSPORT:'gmail',MEDIA_URL:'http://127.0.0.1:8080',
 RENDER_EXTERNAL_URL:providerOrigin,ADMIN_EMAIL:'staff@example.org',SUPPORT_EMAIL:'help@example.org',
 MAIL_FROM:'staff@example.org',STAGING_EMAILS:'staff@example.org,member@example.org',COHORT_START:'2030-01-01',
 APP_SECRET:appSecret,MEDIA_SECRET:'different-worker-secret-for-test-only',
 DATABASE_URL:'postgresql://coaching_app.test:synthetic-password@db.example.org:5432/postgres',
 S3_ENDPOINT:'https://storage.example.org/storage/v1/s3',S3_REGION:'test',S3_BUCKET:'private-test',
 S3_ACCESS_KEY_ID:'test-id',S3_SECRET_ACCESS_KEY:'test-key',
 GOOGLE_CLIENT_ID:'test-client',GOOGLE_CLIENT_SECRET:'synthetic-google-secret',
 GOOGLE_REFRESH_TOKEN:'test-token',GOOGLE_CALENDAR_ID:'calendar@example.org'
}
function run(args,settings={}){
 return spawnSync(process.execPath,args,{env:{...config,...settings},encoding:'utf8',timeout:5000})
}
test('Render uses the assigned HTTPS address and rejects an invalid explicit origin',()=>{
 const inspect=['--input-type=module','-e',"import {origin,problems} from './server/config.mjs'; console.log(JSON.stringify({origin,issues:problems()}))"]
 let result=run(inspect)
 assert.equal(result.status,0,result.stderr)
 assert.deepEqual(JSON.parse(result.stdout),{origin:providerOrigin,issues:[]})
 result=run(inspect,{APP_ORIGIN:'https://coaching.example.org/'})
 assert.equal(result.status,0,result.stderr)
 assert.deepEqual(JSON.parse(result.stdout).issues,['APP_ORIGIN must be HTTPS without a trailing slash'])
})
test('Render reports startup configuration problems without printing environment values',()=>{
 const result=run(['scripts/render.mjs'],{
  COHORT_START:'',GOOGLE_REFRESH_TOKEN:'',STAGING_EMAILS:'member@example.org',
  DATABASE_URL:'postgresql://postgres:synthetic-password@db.example.org:5432/postgres'
 })
 assert.equal(result.status,1)
 for(const issue of ['COHORT_START missing','GOOGLE_REFRESH_TOKEN missing','STAGING_EMAILS must include ADMIN_EMAIL','DATABASE_URL invalid']){
  assert.ok(result.stderr.includes(issue),issue)
 }
 for(const value of [appSecret,'synthetic-password','synthetic-google-secret','member@example.org']){
  assert.ok(!result.stderr.includes(value),'Startup log leaked a configuration value')
 }
})
