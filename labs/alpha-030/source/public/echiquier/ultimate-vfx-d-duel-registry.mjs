// Central D registry: all 67 static manifests, one reviewed slice per family.
import {createVisualRegistry} from './ultimate-vfx-registry.mjs?v=27.0';
import {DUEL_SLICE as b1} from './ultimate-vfx-b1-duel-observer.mjs?v=27.0';
import {DUEL_SLICE as b2} from './ultimate-vfx-b2-duel-observer.mjs?v=27.0';
import {SLICE as b3} from './ultimate-vfx-b3.mjs?v=27.0';
import {DUEL_SLICE as c1a} from './ultimate-vfx-c1a-duel-observer.mjs?v=27.0';
import {DUEL_SLICE as c1b} from './ultimate-vfx-c1b-duel-observer.mjs?v=27.0';
import {DUEL_SLICE as c2a} from './ultimate-vfx-c2a-duel-observer.mjs?v=27.0';
import {DUEL_SLICE as c2b} from './ultimate-vfx-c2b-duel-observer.mjs?v=27.0';
import {DUEL_SLICE as c3} from './ultimate-vfx-c3-duel-observer.mjs?v=27.0';
import {DUEL_SLICE as d1} from './ultimate-vfx-d1-duel-observer.mjs?v=27.0';
import {DUEL_SLICE as d2} from './ultimate-vfx-d2-duel-observer.mjs?v=27.0';
import {DUEL_SLICE as d3} from './ultimate-vfx-d3-duel-observer.mjs?v=27.0';
export const DUEL_VISUAL_REGISTRY=createVisualRegistry([b1,b2,b3,c1a,c1b,c2a,c2b,c3,d1,d2,d3]);
