import relay from '../../../relay.mjs';
// Explicitly close the bare API prefix instead of falling back to static files.
export const onRequest=context=>relay.fetch(context.request,context.env);
