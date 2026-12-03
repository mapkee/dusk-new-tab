const fs=require('node:fs');
const sharp=require(process.env.DUSK_SHARP||'sharp');
const items=JSON.parse(fs.readFileSync('extension/wallpapers.js','utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
(async()=>{for(const item of items.filter(i=>i.vector)){await sharp('extension/'+item.image).resize(600,375,{fit:'cover'}).webp({quality:88}).toFile('extension/'+item.thumb);}console.log('Vector thumbnails ready')})().catch(e=>{console.error(e);process.exit(1)});
