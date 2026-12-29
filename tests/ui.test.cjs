const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../web/core.js');
test('UI renderiza feed, detalhes, favoritos e configurações sem erro de execução',async()=>{
 const nodes={},handlers={},store={};
 const doc={getElementById:id=>nodes[id]??(nodes[id]={textContent:'',innerHTML:'',classList:{toggle(){},add(){},remove(){}}}),addEventListener:(event,cb)=>handlers[event]=cb};
 const context={Core:C,document:doc,window:{scrollTo(){},open(){}},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},setTimeout:()=>0,clearTimeout(){},navigator:{},URLSearchParams,AbortSignal,console};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../web/ui.js'),'utf8'),context);
 const main=()=>nodes.main.innerHTML,click=(act,extra={})=>handlers.click({target:{closest:()=>({dataset:{act,...extra}})}});
 assert.match(main(),/Merendeiro/);assert.match(main(),/Modo demonstração/);assert.match(main(),/Incompatíveis/);
 click('expand',{i:'0'});assert.match(main(),/Composição da relevância/);
 click('favorite',{i:'0'});click('nav',{view:'saved'});assert.match(main(),/Salvos/);assert.equal((main().match(/class="job"/g)||[]).length,1);
 click('nav',{view:'settings'});click('section',{section:'weights'});assert.match(main(),/Pesos de ordenação/);handlers.input({target:{dataset:{weight:'salary'},value:'95'}});assert.ok(JSON.parse(store['tetagov:settings']).weights.salary===95);
 click('settingsBack');click('section',{section:'sources'});assert.match(main(),/Editais do Brasil/);assert.match(main(),/QAPI/);
 const date=C.localDate();await handlers.change({target:{id:'importFeed',files:[{size:500,text:async()=>JSON.stringify({schemaVersion:1,date,items:[{id:'t',date,title:'Teste importado',city:'Cascavel',url:'https://example.com'}]})}]}});
 assert.match(main(),/Teste importado/);assert.doesNotMatch(main(),/Modo demonstração/);assert.match(main(),/JSON importado/);click('expand',{i:'0'});assert.match(main(),/A conferir/);
});
