export function addFeatures({THREE,group,body,mats,sphere}){
 for(const x of [-.25,.25]){
  const ear=new THREE.Mesh(new THREE.ConeGeometry(.17,.38,4),body);
  ear.position.set(x,1.45,0);
  ear.rotation.z=x<0?.18:-.18;
  ear.castShadow=true;
  group.add(ear);
 }
 return {};
}
