import relay from '../relay.mjs';
export const onRequest=({request,env})=>relay.fetch(request,env);
