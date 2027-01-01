import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import * as artCatalog from '../public/echiquier/art-catalog.mjs';
import * as cursor from '../public/echiquier/ultimate-vfx-cursor.mjs';
import * as duel from '../public/echiquier/ultimate-vfx-duel.mjs';
import * as motion from '../public/echiquier/ultimate-vfx-motion.mjs';
import * as tornado from '../public/echiquier/tornado-motion.mjs';

export const currentPrivateClientSource=await readFile(new URL('../server/ui/private-client.mjs',import.meta.url),'utf8');

// Normal Node vm contexts do not support SourceTextModule without experimental flags.
// Resolve exactly the browser's real, side-effect-free, same-origin art module to its
// native ESM namespace. Preserve its imported bindings and execute the whole client
// body (including top-level await) in the VM context. Unknown imports fail closed.
export function runPrivateClientModule(context,source=currentPrivateClientSource){
 const modules={'/private-art-catalog.mjs':artCatalog,'/ultimate-vfx-cursor.mjs':cursor,'/ultimate-vfx-duel.mjs':duel,'/ultimate-vfx-motion.mjs':motion,'/tornado-motion.mjs?v=26.0':tornado};
 const names=[],values=[];let body=source;
 while(body.startsWith('import ')){const match=/^import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];\r?\n/.exec(body);if(!match||!Object.hasOwn(modules,match[2]))throw Error('Unsupported private client import');const exports=modules[match[2]];for(const name of match[1].split(',').map(x=>x.trim())){if(!/^[A-Za-z_$][\w$]*$/.test(name)||!Object.hasOwn(exports,name)||names.includes(name))throw Error('Unsupported private client binding: '+name);names.push(name);values.push(exports[name]);}body=body.slice(match[0].length);}
 const evaluate=vm.compileFunction('return (async () => {\n'+body+'\n})();',names,{filename:'private-client.mjs',parsingContext:context});
 return evaluate(...values);
}
