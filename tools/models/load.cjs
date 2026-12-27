const vm=require('node:vm'),fs=require('node:fs'), path=require('node:path');
const ctx=vm.createContext({console, TextDecoder, TextEncoder, URL, setTimeout});
for(const file of ['vendor/three','sections','solids','glb'])vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../../3d',file+'.js'),'utf8'),ctx,{filename:file});
module.exports=vm.runInContext('({T:THREE,Sections,PlayerSolids,PlayerGLB})',ctx);
