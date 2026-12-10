import { OBSTACLES } from './lessons.js?art=20261024';
import { equipmentArtwork } from './scene-equipment.js?art=20261024';

const ITEMS = Object.freeze({
  fog: ['megaphone', 'compass'],
  ravine: ['ladder', 'bridge'],
  cliff: ['shovel', 'rope'],
  summit: ['flag', 'rope'],
});
const VIEWS = Object.freeze({
  megaphone: '-12 -51 90 86',
  compass: '-37 -73 74 84',
  ladder: '-79 -48 158 96',
  bridge: '-38 -22 76 86',
  shovel: '-43 -66 125 168',
  rope: '-37 -37 86 122',
  flag: '-16 -123 96 194',
});

/** Both possibilities stay visible without revealing which response earns one. */
export function renderSceneItems(obstacle) {
  const key = Object.hasOwn(ITEMS, obstacle) ? obstacle : 'fog';
  const labels = [OBSTACLES[key].wrongTool, OBSTACLES[key].tool];
  return `<aside class="scene-items" aria-label="Possible equipment for ${OBSTACLES[key].name}"><ul class="scene-item-list">${ITEMS[key].map((item, index) => {
    // Preview art must not match selectors used to animate the tool in his hands.
    const artwork = equipmentArtwork(item).replaceAll('scene-', 'item-preview-');
    return `<li class="scene-item" data-item="${item}"><svg class="scene-item-icon" viewBox="${VIEWS[item]}" aria-hidden="true" focusable="false">${artwork}</svg><span class="scene-item-name">${labels[index]}</span></li>`;
  }).join('')}</ul></aside>`;
}
