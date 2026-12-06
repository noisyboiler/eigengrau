// Round 286: Sleepwalking is not in the app. The website's effects.js still lists it, so its module is
// replaced in the app's visuals bundle by this empty stand-in (no doors, figure, footsteps or paintings).
export const sleepwalking = { id: "sleepwalking", name: "Sleepwalking", init: () => ({}), draw: () => {} };
