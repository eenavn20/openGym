'use strict'
const {readFileSync,writeFileSync}=require('node:fs')
const {resolve}=require('node:path')
const {Resvg}=require('@resvg/resvg-js')
const source=readFileSync(resolve(__dirname,'../figma-final/public/grind-mode.svg'),'utf8')
const glyph=source.match(/<path\b[^>]*\/>/)?.[0]
if(!glyph)throw Error('Missing JACKED skull path')
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">'+
 '<rect width="256" height="256" rx="46" fill="#08090d"/>'+
 '<rect x="7" y="7" width="242" height="242" rx="42" fill="none" stroke="#FF304E" stroke-width="8"/>'+
 '<g transform="translate(40 40) scale(5.5)">'+glyph+'</g></svg>'
const png=new Resvg(svg).render().asPng()
const header=Buffer.alloc(22)
header.writeUInt16LE(1,2)
header.writeUInt16LE(1,4)
header.writeUInt16LE(1,10)
header.writeUInt16LE(32,12)
header.writeUInt32LE(png.length,14)
header.writeUInt32LE(22,18)
writeFileSync(resolve(__dirname,'jacked.ico'),Buffer.concat([header,png]))
