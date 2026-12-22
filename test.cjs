const {spawnSync}=require('node:child_process')
const assert=require('node:assert/strict')
function check(before,after,lang,code){
  const r=spawnSync(process.execPath,['check.cjs',before,after,'key','en',lang],{cwd:__dirname,encoding:'utf8'})
  assert.equal(r.status,code,r.stderr)
  return code===2?[]:JSON.parse(r.stdout)
}
const a='patch-1.csv', b='patch-2.csv'
assert.deepEqual(check(a,b,'zh_CN',1),[
  {key:'map.harbor',flags:['missing']},
  {key:'loot.coins',flags:['token']},
  {key:'skill.blink',flags:['stale','number']}
])
assert.deepEqual(check(a,b,'es',0),[{key:'skill.blink',flags:['changed']}])
assert.deepEqual(check(b,b,'es',0),[])
check(a,b,'not-a-column',2)
console.log('Passed four regression cases.')
