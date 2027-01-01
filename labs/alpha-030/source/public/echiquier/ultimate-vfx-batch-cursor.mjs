// Imported only by B/C/D entrypoints once approved; A's static route graph stays unchanged.
import {createVisualCommitGate} from './ultimate-vfx-cursor.mjs?v=27.0';
import {PILOT_VISUAL_SIGNATURES,sanitizeVisualBatch} from './ultimate-vfx-schema.mjs?v=27.0';
export function createUltimateBatchCursor({signatures=PILOT_VISUAL_SIGNATURES}={}){const gate=createVisualCommitGate();return {reset:gate.reset,acceptBatch:(stamp,events)=>gate.advance(stamp)?sanitizeVisualBatch(events,signatures,stamp.actor):[]};}
