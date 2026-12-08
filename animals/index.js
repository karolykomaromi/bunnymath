import {sphere} from './shared.js';
import {addFeatures as addBunny} from './bunny.js';
import {addFeatures as addCat} from './cat.js';
import {addFeatures as addFox} from './fox.js';
import {addFeatures as addPanda} from './panda.js';
import {addFeatures as addBear} from './bear.js';
import {addFeatures as addChick} from './chick.js';
import {addFeatures as addHamster} from './hamster.js';

const featureBuilders={bunny:addBunny,cat:addCat,fox:addFox,panda:addPanda,bear:addBear,chick:addChick,hamster:addHamster};

export function createAnimal(THREE,mats,type){
 const group=new THREE.Group();
 const body=type==='panda'||type==='bunny'?mats.white:
  type==='fox'?mats.orange:type==='chick'?mats.yellow:
  type==='cat'?mats.gray:type==='hamster'?mats.tan:mats.brown;
 const isHamster=type==='hamster';
 sphere(THREE,group,body,0,.52,0,isHamster?.47:.42,isHamster?.43:.48,isHamster?.38:.34);
 sphere(THREE,group,body,0,isHamster?1.03:1.08,isHamster?.02:0,.39,isHamster?.36:.39,isHamster?.36:.34);
 sphere(THREE,group,mats.belly,0,.48,isHamster?.31:.285,isHamster?.29:.25,isHamster?.27:.31,isHamster?.11:.09);
 const features=featureBuilders[type]?.({THREE,group,body,mats,sphere:(...args)=>sphere(THREE,...args)})??{};
 if(!features.hasCustomFace){
  for(const x of [-.14,.14]){
   sphere(THREE,group,type==='panda'?mats.dark:mats.eye,x,1.13,.30,.055,.07,.035);
   sphere(THREE,group,mats.white,x-.015,1.16,.33,.018,.02,.012);
  }
  sphere(THREE,group,type==='fox'?mats.belly:mats.brown,0,.98,.34,.11,.09,.08);
  sphere(THREE,group,mats.dark,0,.98,.405,.045,.04,.025);
 }
 if(type==='chick'){
  for(const x of [-.18,.18]) sphere(THREE,group,mats.orange,x,.18,.05,.09,.13,.09);
 }else{
  for(const x of [-.2,.2]) sphere(THREE,group,mats.dark,x,.15,.02,.13,.16,.15);
 }
 return group;
}
