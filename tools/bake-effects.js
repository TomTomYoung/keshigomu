// Optional rebuild from TomTomYoung/DotEditor @ 997d32890599a6c2f0efbbe4bc290f47579390c4.
// node tools/bake-effects.js ../DotEditor   (requires Playwright + Chromium)
// Only the rendered transparent atlas ships with the game.
'use strict';
const fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright');
const src=process.argv[2];
if(!src)throw Error('Pass the path to a local DotEditor checkout.');
const moduleText=name=>fs.readFileSync(path.join(src,'modules/board/animation',name+'.js'),'utf8');
const sheet=name=>'data:image/png;base64,'+fs.readFileSync(path.join(src,'samples',name+'-art.png')).toString('base64');
const entry=require('../effects').rows;
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const page=await browser.newPage({offline:true});
    const url=await page.evaluate(async ({entry,images,modules})=>{
      const moduleURL=source=>URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
      const motion=moduleURL('export function makeCanvas(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return c} export const track=null,frame=null;');
      const poses=moduleURL(modules[0]);
      const groups=moduleURL('import {makeStrikes} from "'+poses+'";export const quickGroups=makeStrikes((name,n,e,count)=>({name,count,w:128,h:128}));');
      const strokes=moduleURL(modules[1].replace('./quick-strikes.js',poses).replace('./node-examples.js',groups).replace('./motion.js',motion));
      const painter=moduleURL(modules[2].replace('./painted-strikes.js',strokes).replace('./motion.js',motion));
      const {pictures,preparePicture,picturePreview}=await import(painter);
      const {paintedStrikes}=await import(strokes);
      const simple=Object.values(paintedStrikes).flat(),full=Object.values(pictures).flat();
      const sheets=await Promise.all(images.map(async url=>{const i=new Image();i.src=url;await i.decode();return i;}));
      const out=document.createElement('canvas');
      out.width=16*128;out.height=entry.length*128;
      const g=out.getContext('2d');
      entry.forEach((name,row)=>{
        const spec=full.find(x=>x.id===name)||simple.find(x=>x.stroke===name);
        const paint=picturePreview(preparePicture(sheets[spec.stroke?1:0],spec));
        // Keep the contact drawing even for short moves, then sample the follow-through.
        for(let i=0;i<16;i++){
          const t=i<4?spec.peak*(.33+i*.67/4):spec.peak+(spec.count-2-spec.peak)*(i-4)/12;
          g.drawImage(paint(Math.round(t)),128*i,128*row);
        }
      });
      return out.toDataURL('image/webp',.93);
    },{entry,images:[sheet('Battle'),sheet('Strikes')],modules:['quick-strikes','painted-strikes','image-effects'].map(moduleText)});
    if(!url.startsWith('data:image/webp;'))throw Error('WebP export failed');
    fs.writeFileSync(path.join(__dirname,'..','effects.webp'),Buffer.from(url.split(',')[1],'base64'));
  }finally{await browser.close();}
})();
