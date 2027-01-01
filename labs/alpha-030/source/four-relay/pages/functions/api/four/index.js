import relay from '../../../relay.mjs';
export const onRequest=context=>relay.fetch(context.request,context.env);
