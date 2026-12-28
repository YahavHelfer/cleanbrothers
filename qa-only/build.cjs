/** Run from website root with node ../r2/web/build.cjs */
const fs=require("node:fs"),p=require("node:path"),vm=require("node:vm");
const req=require("node:module").createRequire(p.resolve("package.json"));
const ts=req("typescript");
const read=file=>fs.readFileSync(file,"utf8");
const out=file=>p.resolve(__dirname,file);
const bundled=new Map();
const libs={
  react:"react/cjs/react.production.js",
  "react/jsx-runtime":"react/cjs/react-jsx-runtime.production.js",
  "react-dom":"react-dom/cjs/react-dom.production.js",
  "react-dom/client":"react-dom/cjs/react-dom-client.production.js",
  scheduler:"scheduler/cjs/scheduler.production.js",
};
const mock={
 "next/link":"module.exports=({children})=>children",
 "next/navigation":"exports.usePathname=()=>location.pathname",
 "next/script":"module.exports=props=>{ window.fixtureTag = props; return null }",
 "next/server":"exports.NextResponse=Response",
 "@supabase/supabase-js":"throw new Error('fixture: no upload')",
 "./PropertyGuide.module.css":"module.exports={direct:'direct'}",
};
function resolveMod(id,parent){
 if(Object.hasOwn(libs,id)||Object.hasOwn(mock,id))return id;
 const base=id.startsWith("@/")?"src/"+id.slice(2):p.join(p.dirname(parent),id);
 const path=[base,base+'.ts',base+'.tsx',base+'.json'].find(f=>fs.existsSync(f)&&fs.statSync(f).isFile());
 if(!path)throw Error(parent+" requires "+id);
 return path;
}
function add(id){
 if(bundled.has(id))return;
 bundled.set(id,"");
 let body=mock[id]|| (libs[id] ? read("node_modules/"+libs[id]) : id.endsWith(".json") ? "module.exports="+read(id) :
   ts.transpileModule(read(id),{fileName:id,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText);
 body=body.replace(/require\(["']([^"']+)["']\)/g,(_,sub)=>{const key=resolveMod(sub,id);add(key);return 'get('+JSON.stringify(key)+')'});
 bundled.set(id,JSON.stringify(id)+':function(module,exports){'+body+'\n}');
}
['react','react-dom/client','src/components/ContactForm.tsx','src/components/PropertyDirect.tsx','src/components/GoogleAdsTag.tsx','src/components/MarketingAttributionTracker.tsx','src/app/api/contact-lead/route.ts'].forEach(add);
async function build(){
 let css=read("src/app/globals.css");
 try {
   css=(await req("postcss")([req("@tailwindcss/postcss")({base:process.cwd(),optimize:true})]).process(css,{from:p.resolve('src/app/globals.css')})).css;
 }catch(e){ console.error(e.message); process.exitCode=1; return; }
 const bundle="const modules={"+[...bundled.values()].join(',\n')+"};\n"+read(out("fixture.js"));
 new vm.Script(bundle);
 const html=read(out("frame.html")).replace("/*CSS*/",()=>css+"\n"+read("src/components/PropertyGuide.module.css")).replace("/*SCRIPT*/",()=>bundle.replace(/<\/script/ig,"<\\/script"));
 fs.writeFileSync(out("index.html"),html);
 console.log("bundled "+bundled.size+" modules, "+html.length+" chars");
}
build();
