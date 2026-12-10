// Changed for Ployz from supabase/supabase docker/volumes/functions/hello/index.ts: answers without an API key so it can be the health check.
export default {
  fetch: () => Response.json({ message: "Hello from Edge Functions!" }),
};
