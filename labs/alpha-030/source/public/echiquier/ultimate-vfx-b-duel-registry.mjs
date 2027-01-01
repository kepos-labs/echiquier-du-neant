// Local duel only. Never load local observers on private/four paths.
import {createVisualRegistry} from './ultimate-vfx-registry.mjs?v=27.0';
import {DUEL_SLICE as b1} from './ultimate-vfx-b1-duel-observer.mjs?v=27.0';
import {DUEL_SLICE as b2} from './ultimate-vfx-b2-duel-observer.mjs?v=27.0';
import {SLICE as b3} from './ultimate-vfx-b3.mjs?v=27.0';
export const DUEL_VISUAL_REGISTRY=createVisualRegistry([b1,b2,b3]);
