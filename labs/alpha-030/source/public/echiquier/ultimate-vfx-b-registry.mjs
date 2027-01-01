// Four-seat registry: no local duel observers or private DTO expansion.
import {createVisualRegistry} from './ultimate-vfx-registry.mjs?v=27.0';
import {SLICE as b1} from './ultimate-vfx-b1.mjs?v=27.0';
import {SLICE as b2} from './ultimate-vfx-b2.mjs?v=27.0';
import {SLICE as b3} from './ultimate-vfx-b3.mjs?v=27.0';
export const FOUR_VISUAL_REGISTRY=createVisualRegistry([b1,b2,b3]);
