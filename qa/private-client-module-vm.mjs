import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import * as artCatalog from '../public/echiquier/art-catalog.mjs';

export const currentPrivateClientSource=await readFile(new URL('../server/ui/private-client.mjs',import.meta.url),'utf8');

// Normal Node vm contexts do not support SourceTextModule without experimental flags.
// Resolve exactly the browser's real, side-effect-free, same-origin art module to its
// native ESM namespace. Preserve its imported bindings and execute the whole client
// body (including top-level await) in the VM context. Unknown imports fail closed.
export function runPrivateClientModule(context,source=currentPrivateClientSource){
 const importLine=/^import\s*\{([^}]+)\}\s*from\s*['"]\/private-art-catalog\.mjs['"];\r?\n/;
 const match=importLine.exec(source);
 const names=match?match[1].split(',').map(name=>name.trim()):[];
 for(const name of names)if(!/^[A-Za-z_$][\w$]*$/.test(name)||!Object.hasOwn(artCatalog,name))throw Error('Unsupported private client catalogue import: '+name);
 const body=match?source.slice(match[0].length):source;
 const evaluate=vm.compileFunction('return (async () => {\n'+body+'\n})();',names,{filename:'private-client.mjs',parsingContext:context});
 return evaluate(...names.map(name=>artCatalog[name]));
}
