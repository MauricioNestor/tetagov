'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{execFileSync}=require('node:child_process'),C=require('../web/core.js');
test('build do Pages separado, dados reais por padrão e busca no feed',async()=>{
 const root=path.resolve(__dirname,'..'),android=path.join(root,'app/src/main/assets/index.html'),before=fs.readFileSync(android,'utf8');
 execFileSync(process.execPath,[path.join(root,'web/pages.cjs')]);const html=fs.readFileSync(path.join(root,'dist/pages/index.html'),'utf8');
 assert.equal(fs.readFileSync(android,'utf8'),before);assert.match(html,/window.TetaGovWeb=true/);assert.match(html,/id="desktopSearch"/);assert.match(html,/class="web-app"/);
 const date=C.localDate(),items=[{id:'a',title:'Merendeiro',city:'Cascavel',uf:'PR',date,url:'https://example.com/a'},{id:'b',title:'Analista de Sistemas',city:'Foz do Iguaçu',uf:'PR',date,url:'https://example.com/b'}],nodes={},handlers={},store={},calls=[];
 const doc={getElementById:id=>nodes[id]??(nodes[id]={textContent:'',innerHTML:'',dataset:{},classList:{toggle(){},add(){},remove(){}}}),addEventListener:(event,cb)=>handlers[event]=cb};
 const context={Core:C,document:doc,window:{TetaGovWeb:true,scrollTo(){},open(){}},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},fetch:async url=>{calls.push(url);return {ok:true,json:async()=>url.includes('raw.githubusercontent.com')?{schemaVersion:1,date,items}:[]}},setTimeout:()=>0,clearTimeout(){},navigator:{},URLSearchParams,AbortSignal,console};
 vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'web/ui.js'),'utf8'),context);await new Promise(setImmediate);
 assert.match(nodes.main.innerHTML,/Merendeiro/);assert.match(nodes.main.innerHTML,/Analista de Sistemas/);assert.doesNotMatch(nodes.main.innerHTML,/Modo demonstração/);assert.ok(calls.some(u=>u.includes('/feed/data/')));assert.equal(nodes.main.dataset.view,'feed');
 handlers.input({target:{id:'desktopSearch',value:'foz iguacu',dataset:{}}});assert.doesNotMatch(nodes.main.innerHTML,/Merendeiro/);assert.match(nodes.main.innerHTML,/Analista de Sistemas/);
 handlers.input({target:{id:'desktopSearch',value:'zzzzz',dataset:{}}});assert.match(nodes.main.innerHTML,/Nenhum resultado para a busca/);
 handlers.input({target:{id:'desktopSearch',value:'',dataset:{}}});assert.match(nodes.main.innerHTML,/Merendeiro/);
 handlers.click({target:{closest:()=>({dataset:{act:'nav',view:'settings'}})}});assert.equal(nodes.desktopSearchWrap.hidden,true);assert.doesNotMatch(nodes.main.innerHTML,/data-section="notifications"/);
});
