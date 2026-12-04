// Dejvická Valley — Wildlife System (skeleton)
// The Oski-the-Bear Berkeley mascot was removed in the T3 fix round 1
// (it was not part of the Dejvice slice). This module remains as the place
// T5+ will add Divoká Šárka boars and other slice wildlife. Until then it
// returns inert renderables.

export function createWildlifeSystem(worldMap) {
  return {
    oski: null,
    update() {},
    getRenderables() { return []; },
    getSkyRenderables() { return []; },
    getNearestOski() { return null; },
    getOskiDistance() { return Infinity; },
    interactOski() { return null; },
    spawnSparkles() {},
  };
}
