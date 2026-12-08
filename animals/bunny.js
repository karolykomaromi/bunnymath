export function addFeatures({THREE,group,body,mats,sphere}){
 for(const x of [-.19,.19]){
  sphere(group,body,x,1.67,0,.12,.42,.12);
  sphere(group,mats.pink,x,1.68,.105,.065,.30,.035);
 }
 return {};
}
