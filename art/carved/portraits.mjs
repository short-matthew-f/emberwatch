// Poses only. All components, including the sprout, are on the live rig.
// Camera faces +Z surfaces. Keep the eyes separate from held equipment.
export async function stageHeroes(names) {
  const { view, T, workshop } = window.stage;
  const { strike } = await import("./motion.js");
  for (const [k, name] of names.entries()) {
    const g = new T.Group();
    g.name = name;
    view.hero(g, { hero: k });
    strike(
      g,
      { hero: k },
      { load: k === 0 ? 1 : 0, strike: 0, spent: false },
      0,
      0,
      false,
    );
    const {
      head,
      arms,
      joints,
      grip,
      shield,
      tail,
      mantle,
      focus,
      scarf,
      cape,
      sprout,
      bottle,
    } = g.userData;
    const [free, main] = arms;
    const hand = free.userData.hand;
    cape.rotation.x = 0.56;
    g.rotation.y = [0.68, -0.26, 0.11, -0.15, -0.35, -0.27][k];
    for (const leg of joints.filter((p) => !p.userData.arm))
      leg.rotation.z = leg.userData.sign * 0.36;
    switch (k) {
      case 0: // The split second before the release.
        head.rotation.set(0.077, 0.16, -0.09);
        grip.position.set(0.25, 1.4, 0.49);
        grip.rotation.set(-0.09, 0.05, -0.13);
        free.rotation.set(0, 0, 0);
        // The drawing glove grips the nock, including the flex of the bow.
        g.userData.drawBow();
        scarf.rotation.x = 0.14;
        tail.rotation.set(0.44, 0.14, 0);
        break;
      case 1: // Shield forward, hammer held in reserve.
        shield.position.set(-0.91, 1, 0.8);
        shield.rotation.set(-0.16, 0.21, 0.16);
        head.rotation.set(0.11, 0.15, -0.1);
        grip.position.set(0.69, 1.46, 0.08);
        grip.rotation.set(-0.72, -0.24, -0.22);
        break;
      case 2: // Elevate the spell and fan out the wing tips.
        head.rotation.set(-0.21, 0.16, -0.11);
        mantle.forEach((wing, i) => (wing.rotation.z = (i ? 1 : -1) * 0.83));
        grip.position.set(0.66, 1.49, 0.05);
        grip.rotation.set(-0.17, 0, -0.34);
        focus.rotation.y = 0.17;
        free.rotation.set(-0.34, -0.49, -0.52);
        break;
      case 3: // Cradle the new shoot. Eyes follow the palm.
        head.rotation.set(0.145, -0.21, -0.096);
        grip.position.set(0.81, 1.15, 0.07);
        grip.rotation.set(0, -0.28, -0.18);
        free.rotation.set(-0.29, -0.41, -0.32);
        hand.position.set(-0.29, -0.09, 0.62);
        sprout.rotation.set(0.14, 0.61, 0.32);
        sprout.scale.setScalar(1.21);
        break;
      case 4: // A raised command hand and planted scepter.
        head.rotation.set(-0.085, -0.17, 0.05);
        grip.position.set(0.78, 1.22, -0.11);
        grip.rotation.set(-0.06, 0.05, -0.12);
        focus.rotation.y = 0.35;
        free.rotation.set(-0.68, -0.76, -0.31);
        hand.position.set(-0.31, -0.07, 0.69);
        hand.rotation.set(0.14, 0.23, -0.31);
        break;
      case 5: // Look past the flask before throwing it.
        head.rotation.set(0.04, 0.11, -0.22);
        grip.position.set(0.79, 1.46, -0.03);
        grip.rotation.set(-1.13, 0.39, -0.19);
        bottle.rotation.set(1.13, 0, 0.24);
        free.rotation.set(-0.37, -0.6, -0.3);
        tail.rotation.set(0.13, -0.19, 0);
        break;
    }
    free.userData.reach();
    main.rotation.copy(grip.rotation);
    main.position.copy(grip.position);
    g.position.x = k * 10;
    workshop.add(g);
  }
}
