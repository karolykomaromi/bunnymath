export function addFeatures({THREE,group,body,mats,sphere}){
 for(const x of [-.25,.25]){
  sphere(group,body,x,1.3,0,.16,.17,.12);
  sphere(group,mats.pink,x,1.3,.105,.09,.1,.035);
 }
 // Hamsters have a broader head, so bring their eyes inward and slightly
 // down to sit naturally on the face instead of using the shared eye spacing.
 for(const x of [-.1,.1]){
  sphere(group,mats.eye,x,1.10,.345,.052,.064,.035);
  sphere(group,mats.white,x-.012,1.125,.375,.017,.019,.012);
 }
 // Joined pale cheek pouches frame a little bear-like nose and muzzle.
 for(const x of [-.044,.044]) sphere(group,mats.belly,x,.91,.32,.11,.09,.055);
 sphere(group,mats.belly,0,.98,.34,.11,.09,.08);
 sphere(group,mats.dark,0,.98,.405,.045,.04,.025);
 return {hasCustomFace:true};
}
