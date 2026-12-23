import {VectorTile} from '@mapbox/vector-tile'
import Pbf from 'pbf'
import fs from 'node:fs'
let all=[],counts={}
for(let x=0;x<4;x++)for(let y=0;y<4;y++){
 let tile=new VectorTile(new Pbf(fs.readFileSync('vectors/'+(11680+x)+'-'+(7668+y)+'.pbf')))
 for(let name of ['landcover','landuse','transportation','water','building']){
  const l=tile.layers[name]
  for(let i=0;i<(l?.length||0);i++){
   const f=l.feature(i),kind=f.properties.class||name
   if(f.type===1)continue
   counts[kind]=(counts[kind]||0)+1
   const paths=f.loadGeometry().map(path=>path.map(({x:a,y:b})=>[+(64*(x+a/f.extent)).toFixed(3),+(64*(y+b/f.extent)).toFixed(3)]))
   all.push([name,kind,paths,x,y])
  }
 }
}
fs.writeFileSync('map-vectors.json',JSON.stringify(all))
console.log(counts)
