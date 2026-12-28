import {replayJournal,stateDigest} from '../public/echiquier/match-codec.mjs';
let text='';for await(const chunk of process.stdin)text+=chunk;
const {initial,entries}=JSON.parse(text);const state=await replayJournal(initial,entries);process.stdout.write(await stateDigest(state));
