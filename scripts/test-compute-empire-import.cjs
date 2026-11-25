// Run: node scripts/test-compute-empire-import.cjs [path-to-export.json]
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const source=fs.readFileSync(path.join(__dirname,"../ui/compute-empire.html"),"utf8").replace(/\r\n/g,"\n");
const cut=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j);};
const helpers=cut("const newEmpireTiming=","function advanceEmpireTiming");
const research=cut("const RESEARCH_PATHS=","function researchTier");
const job=source.match(/const validResearchJob=[^\n]*/)[0];
const valid=source.match(/function validOffer\(c\)\{[^\n]*\}/)[0];
const code=cut("const MAX_IMPORT_BYTES=","let importCandidate=");
const {validateEmpireImport,prepareImportedEmpire,commitEmpireImport}=new Function('const DIFFICULTIES={garage:{},venture:{},bootstrap:{}};'+helpers+research+job+'\n'+valid+'\n'+code+'\nreturn {validateEmpireImport,prepareImportedEmpire,commitEmpireImport};')();
const base={version:1,companyName:"Fixture",ceoName:"QA",difficulty:"bootstrap",credits:2000000000000,cores:2,racks:1,boards:1,ingress:1,clock:1,ram:1,cooling:1,gpu:0,power:1,empireDevAssisted:false};
const wrap=save=>JSON.stringify({format:"compute-empire-save-export",exportVersion:1,save});
const expectRejected=raw=>assert.throws(()=>validateEmpireImport(raw));
assert.equal(validateEmpireImport(wrap(base)).credits,base.credits);
assert.equal(validateEmpireImport("\uFEFF"+wrap(base)).companyName,"Fixture");
for(const raw of ["{",JSON.stringify(base),wrap({...base,version:2}),wrap({...base,cores:999}),wrap({...base,maintenance:{people:[null]}}),wrap({...base,boardSlots:[0]}),wrap({...base,empireTiming:{version:1,eligible:true,activeSeconds:-1,offlineSeconds:0}}),wrap({...base,queueJobs:[null]}),wrap({...base,credits:null}),wrap({...base,companyName:""}),wrap({...base,researchUnlocks:{unknown:1}}),wrap({...base,constructor:{}})])expectRejected(raw);
const x=validateEmpireImport(wrap({...base,empireTiming:{version:1,eligible:true,createdAt:100,activeSeconds:100,offlineSeconds:25,completion:{activeSeconds:90,offlineSeconds:20,at:120}}}));
const imported=prepareImportedEmpire(x,"new-id",500);
assert.equal(imported.empireImported,true);assert.equal(imported.empireDevAssisted,false);assert.equal(imported.empireTiming.eligible,false);
assert.equal(imported.empireTiming.completion.activeSeconds,90);assert.equal(imported.empireTiming.offlineSeconds,25);assert.equal(imported.savedAt,500);
assert.equal(prepareImportedEmpire(base,"legacy",500).empireTiming.activeSeconds,0);
const store=new Map([["save","original"],["leaderboard","untouched"]]);
let failKey=null;const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>{if(k===failKey)throw Error("quota");store.set(k,v);},removeItem:k=>store.delete(k)};
failKey="backup";assert.throws(()=>commitEmpireImport(storage,"save","backup","pending",imported));assert.equal(store.get("save"),"original");assert.equal(store.has("pending"),false);
failKey="save";assert.throws(()=>commitEmpireImport(storage,"save","backup","pending",imported));assert.equal(store.get("save"),"original");assert.equal(store.has("pending"),false);
failKey=null;commitEmpireImport(storage,"save","backup","pending",imported);assert.equal(store.get("backup"),"original");assert.equal(JSON.parse(store.get("save")).empireRoundId,"new-id");assert.equal(JSON.parse(store.get("pending")).roundId,"new-id");assert.equal(store.get("leaderboard"),"untouched");assert.throws(()=>commitEmpireImport(storage,"save","backup","pending",imported));
if(process.argv[2]){const actual=validateEmpireImport(fs.readFileSync(process.argv[2],"utf8"));console.log("PASS: supplied save JSON validated: "+actual.companyName);}
console.log("PASS: import validation, rejection, legacy timing, preserved completion, unranked import, backup and storage failure safeguards");
