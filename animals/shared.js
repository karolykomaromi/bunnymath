export function sphere(THREE,parent,material,x,y,z,sx,sy=sx,sz=sx){
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),material);
 mesh.position.set(x,y,z);
 mesh.scale.set(sx,sy,sz);
 mesh.castShadow=true;
 mesh.receiveShadow=true;
 parent.add(mesh);
 return mesh;
}
