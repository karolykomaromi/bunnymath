export function addFeatures({group,body,mats,sphere}){
 // Soft pink inner ears.
 for(const x of [-.25,.25]){
  sphere(group,body,x,1.3,0,.16,.17,.12);
  sphere(group,mats.pink,x,1.3,.105,.09,.1,.035);
 }

 // Two distinct, plump cheek pouches and a gentle bear-like muzzle and nose.
 for(const x of [-.105,.105]){
  sphere(group,mats.belly,x,.91,.32,.13,.105,.07);
 }
 sphere(group,mats.belly,0,.98,.365,.105,.075,.065);
 sphere(group,mats.brown,0,1.025,.421,.052,.04,.027);
 sphere(group,mats.dark,0,1.025,.445,.025,.02,.015);

 // Small warm-brown eye surrounds soften the dark pupils and make the eyes
 // sit on the face rather than appearing sunken.
 for(const x of [-.13,.13]){
  sphere(group,mats.brown,x,1.11,.333,.073,.084,.045);
  sphere(group,mats.eye,x,1.115,.369,.047,.058,.027);
  sphere(group,mats.white,x-.014,1.137,.391,.019,.022,.012);
 }
 return {hasCustomFace:true};
}
