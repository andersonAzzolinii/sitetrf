import * as THREE from 'three';

// The slider and the fixed pad are separate meshes of assembly 11002495.
// TextContact matches the centre plane of the 308 mm reference workpiece.
export function mountGrip(scene: THREE.Scene, model: THREE.Group) {
  const contact = model.getObjectByName('TextContact')!;
  const slider = model.getObjectByName('SlidingJaw')!;
  const offset = contact.position.y;
  // An invisible reference frame tracks the stem of the HTML heading.
  const word = new THREE.Object3D();
  scene.add(word);
  const { smoothstep, lerp, degToRad } = THREE.MathUtils;
  const axes = Array.from({length: 6}, (_, i) => model.getObjectByName('Axis' + (i + 1))!);
  const tip = new THREE.Vector3();
  const release = new THREE.Vector3();
  const pickup = new THREE.Vector3(.55, .57, 0);
  const dz = Math.atan2(.175, .96);
  const l1 = .9, l2 = Math.hypot(.96, .175);
  // The word is physically parented to the contact only between the two
  // stationary poses. Seeking backwards or skipping frames gives the same pose.
  return (f: number, ratio: number, text: string) => {
    // Centre the wide I between the plates. Keep the leg of R clear of the lip.
    const wideI = text.startsWith('I');
    contact.position.x = wideI ? .244 : .26;
    const reach = .135 + contact.position.x;
    const enter = smoothstep(f, 0, .32);
    const approach = smoothstep(f, .32, .435);
    const clamp = smoothstep(f, .44, .51) - smoothstep(f, .79, .86);
    const travel = smoothstep(f, .51, .79);
    const retract = smoothstep(f, .86, .96);
    const rise = smoothstep(f, .931, 1);
    const lift = Math.sin(travel * Math.PI);
    const tilt = degToRad(-7 * (1 - travel) + 13 * lift);
    release.set(THREE.MathUtils.clamp(.48 * ratio, .70, 1.24) + (wideI ? .06 : 0), 1.04, 0);
    tip.copy(pickup).lerp(release, travel);
    // Withdraw in the plane of the letter until the lip clears the baseline.
    const back = .245 * (1 - approach + retract) + .055 * rise;
    const clearance = .032 * (1 - clamp);
    tip.x -= back * Math.cos(tilt) + clearance * Math.sin(tilt);
    tip.y += .34 * lift + .095 * rise + clearance * Math.cos(tilt) - back * Math.sin(tilt);
    const angle = tilt + degToRad(14 * rise);
    // Planar inverse kinematics include the offset from the flange to the pads.
    const x = tip.x + .43 - .175 - reach * Math.cos(angle) + offset * Math.sin(angle);
    const y = tip.y - .495 - reach * Math.sin(angle) - offset * Math.cos(angle);
    const bend = Math.acos(THREE.MathUtils.clamp((x*x + y*y - l1*l1 - l2*l2)/(2*l1*l2), -1, 1));
    const shoulder = Math.atan2(y, x) + Math.atan2(l2 * Math.sin(bend), l1 + l2 * Math.cos(bend));
    const upper = shoulder - bend - dz;
    const joint = shoulder - Math.PI / 2;
    model.position.x = lerp(.43, -.43, enter);
    model.rotation.y = degToRad(-148);
    axes[0].rotation.y = degToRad(148 * enter);
    axes[1].rotation.z = lerp(degToRad(11), joint, enter) - .24 * Math.sin(enter * Math.PI);
    axes[2].rotation.z = lerp(degToRad(-29), upper - joint, enter);
    axes[3].rotation.x = degToRad(24 * (1 - enter));
    axes[4].rotation.z = lerp(degToRad(-26), angle - upper, enter);
    axes[5].rotation.x = degToRad(-18 * (1 - enter));
    slider.position.y = -.075 * (1 - clamp);
    const held = f >= .51 && f <= .79;
    const parent = held ? contact : scene;
    if (word.parent !== parent) parent.add(word);
    if (held) {
      word.position.set(0, 0, 0);
      word.rotation.set(0, 0, 0);
    } else {
      word.position.copy(f < .51 ? pickup : release);
      word.rotation.z = f < .51 ? degToRad(-7) : 0;
    }
    return { contact, slider, word, held, release };
  };
}
