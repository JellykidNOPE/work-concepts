/** All routes and equipment attachments share this scene-relative coordinate system. */
export const SCENE = Object.freeze({ width: 1000, height: 780, safe: Object.freeze({ left: 24, top: 24, right: 976, bottom: 756 }) });
export const CHARACTER = Object.freeze({ width: 200, height: 300 });
const point = (x, y) => Object.freeze({ x: x / SCENE.width, y: y / SCENE.height });
export const ANCHORS = Object.freeze({
  leftHand: Object.freeze({ x: -.18, y: -.54 }),
  rightHand: Object.freeze({ x: .28, y: -.54 }),
  mouth: Object.freeze({ x: .05, y: -.74 }),
  backpack: Object.freeze({ x: -.36, y: -.52 }),
  torso: Object.freeze({ x: .02, y: -.39 }),
  ground: Object.freeze({ x: 0, y: 0 }),
});
export const ROUTES = Object.freeze({
  fog: Object.freeze([point(260,650), point(385,615), point(510,565), point(700,515)]),
  ravine: Object.freeze([point(232,454), point(320,454), point(460,460), point(620,460), point(760,454), point(835,454)]),
  cliff: Object.freeze([point(320,680), point(410,650), point(460,585), point(510,505), point(565,430), point(610,375), point(660,350)]),
  summit: Object.freeze([point(260,680), point(390,625), point(480,550), point(565,465), point(640,405), point(695,365), point(750,350)]),
});
export const ENVIRONMENT_ANCHORS = Object.freeze({
  fog: Object.freeze({ direction: point(700,515) }),
  ravine: Object.freeze({ left: point(315,454), right: point(805,454) }),
  cliff: Object.freeze({ rope: point(655,340) }),
  summit: Object.freeze({ rope: point(738,340), flag: point(840,350) }),
});
const clamp = value => Math.max(0, Math.min(1, Number(value) || 0));

/** Piecewise path interpolation by distance avoids a jump between route segments. */
export function routeAt(obstacle, progress = 0) {
  const route = ROUTES[obstacle] || ROUTES.fog;
  const points = route.map(({x,y}) => ({ x: x * SCENE.width, y: y * SCENE.height }));
  const lengths = points.slice(1).map((next,i) => Math.hypot(next.x-points[i].x, next.y-points[i].y));
  let remaining = clamp(progress) * lengths.reduce((sum,length)=>sum+length,0);
  for (let i=0;i<lengths.length;i++) {
    if (remaining <= lengths[i] || i === lengths.length-1) {
      const ratio = lengths[i] ? remaining / lengths[i] : 0;
      return { x: points[i].x+(points[i+1].x-points[i].x)*ratio, y: points[i].y+(points[i+1].y-points[i].y)*ratio, scale: 1 };
    }
    remaining -= lengths[i];
  }
  return { ...points[0], scale: 1 };
}

export function anchorAt(position, name) {
  const anchor = ANCHORS[name] || ANCHORS.ground;
  const scale = Number(position?.scale) || 1;
  return { x: (Number(position?.x)||0)+anchor.x*CHARACTER.width*scale, y: (Number(position?.y)||0)+anchor.y*CHARACTER.height*scale };
}

export function characterBounds(position) {
  const scale = Number(position?.scale) || 1;
  return { left: position.x-CHARACTER.width/2*scale, right: position.x+CHARACTER.width/2*scale, top: position.y-CHARACTER.height*scale, bottom: position.y };
}
