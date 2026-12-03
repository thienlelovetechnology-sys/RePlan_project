// Runs without a Gemini key or platform-specific esbuild binaries.
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import express from 'express';
const tmp=fs.mkdtempSync(path.join(process.cwd(),'defense-check-'));
const require=createRequire(import.meta.url);
const emit=(file)=>{const output=path.join(tmp,file.replace(/\.tsx?$/,'.cjs'));const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}}).outputText;fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,code);return require(output);};
let server;
try{
  const {DEMO_PLAN,DEMO_ASSIGNMENT,DEMO_SOLUTION,formatTime}=emit('src/defense/pipeline.ts');
  const {transitionWorkflow}=emit('src/workflow/workflow.ts');
  const {createDefenseRouter}=emit('backend/defense.ts');
  assert.equal(formatTime(125),'02:05');
  assert.equal(transitionWorkflow('HOME',{type:'GO_DEFENSE'}),'DEFENSE');
  assert.equal(transitionWorkflow('DEFENSE',{type:'GO_HOME'}),'HOME');
  assert.equal(transitionWorkflow('DEFENSE',{type:'GO_LEARN'}),'LEARN');
  assert.equal(DEMO_PLAN.steps.length,4);assert.equal(DEMO_PLAN.questions.length,3);
  for(const {source} of [...DEMO_PLAN.steps,...DEMO_PLAN.questions])assert.ok((source.role==='assignment'?DEMO_ASSIGNMENT:DEMO_SOLUTION).includes(source.quote),'Demo quote missing');
  const fakeFeedback={summary:'Nhận xét kiểm thử',presentation:'Dàn ý rõ',answers:DEMO_PLAN.questions.map(()=>({status:'supported',feedback:'Có căn cứ'})),review:[]};
  let next=DEMO_PLAN;
  const app=express();app.use('/off',createDefenseRouter(async()=>{throw Error('Should not call model');},()=>false));app.use('/mock',createDefenseRouter(async(_s,parts)=>parts.length===2?fakeFeedback:structuredClone(next),()=>true));
  server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
  const base=`http://127.0.0.1:${server.address().port}`;
  const post=(route,body)=>fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const docs={assignment:{name:'assignment.txt',mime:'text/plain',content:DEMO_ASSIGNMENT},solution:{name:'solution.txt',mime:'text/plain',content:DEMO_SOLUTION}};
  assert.equal((await(await fetch(base+'/off/capabilities')).json()).configured,false);
  assert.equal((await post('/off/analyze',docs)).status,503);
  assert.equal((await post('/mock/analyze',{})).status,400);
  assert.equal((await post('/mock/analyze',{...docs,assignment:{name:'bad.pdf',mime:'application/pdf',content:'bm90YXBkZg=='}})).status,400);
  const response=await post('/mock/analyze',docs);assert.equal(response.status,200);assert.equal((await response.json()).verification,'TXT_QUOTE_CHECK');
  next=structuredClone(DEMO_PLAN);next.steps[0].source.quote='not in document';assert.equal((await post('/mock/analyze',docs)).status,502);
  next=structuredClone(DEMO_PLAN);next.questions[0].source.quote='not in document';const filtered=await post('/mock/analyze',docs);assert.equal(filtered.status,200);assert.equal((await filtered.json()).plan.questions.length,2);
  const evaluated=await post('/mock/evaluate',{plan:DEMO_PLAN,presentation:['','','',''],answers:['a','b','c']});assert.equal(evaluated.status,200);assert.equal((await evaluated.json()).feedback.answers.length,3);
  assert.equal((await post('/mock/evaluate',{plan:DEMO_PLAN,presentation:[],answers:[]})).status,400);
  console.log('Defense smoke passed: demo citations, navigation, validation, missing key, mocked analysis, quote filtering and evaluation. No live Gemini call.');
}finally{if(server)await new Promise(resolve=>server.close(resolve));fs.rmSync(tmp,{recursive:true,force:true});}
