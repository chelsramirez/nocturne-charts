

export let GEO_LAND: number[][][] = [];
export let GEO_BORDERS: number[][] = [];
export let GEO_STATE_LINES: number[][] = [];

let pending: Promise<void> | null = null;

export function loadMapGeometry(): Promise<void> {
  if (!pending) {
    pending = Promise.all([
      import("./geo/GEO_LAND"),
      import("./geo/GEO_BORDERS"),
      import("./geo/GEO_STATE_LINES"),
    ]).then(([land, borders, states]) => {
      GEO_LAND = land.GEO_LAND;
      GEO_BORDERS = borders.GEO_BORDERS;
      GEO_STATE_LINES = states.GEO_STATE_LINES;
    }).catch((error) => {
      pending = null;
      throw error;
    });
  }
  return pending;
}
