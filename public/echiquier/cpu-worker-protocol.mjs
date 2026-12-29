import {decodeCanonical,encodeCanonical,PRIVATE_ENGINE_VERSION} from './match-codec.mjs?v=20.0';
import {chooseCpuAction} from './cpu-strategy.mjs?v=20.0';

// A local browser worker only. Canonical decode validates revision, state and
// byte-for-byte roundtrip; no API, storage or remote computation is involved.
export function computeDiscoveryChoice({id,revision,snapshot,difficulty}){
 if(revision!==PRIVATE_ENGINE_VERSION)throw Error('CPU worker revision mismatch');
 if(!['easy','hard'].includes(difficulty))throw Error('CPU worker difficulty unsupported');
 const game=decodeCanonical(snapshot);
 const move=chooseCpuAction(game,{track:'discovery',difficulty});
 if(encodeCanonical(game)!==snapshot)throw Error('CPU search changed input state');
 return {id,revision,move};
}
