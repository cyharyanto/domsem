// Identifies the source revision that is deployed.
import type { APIRoute } from "astro";
import { REVISION, SITE, curriculum } from "../lib/site.ts";

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify(
      {
        version: REVISION.version,
        commit: REVISION.commit,
        dirty: REVISION.dirty,
        builtAt: REVISION.builtAt,
        source: `${SITE.repo}/tree/${REVISION.commit}`,
        units: curriculum.units.length,
      },
      null,
      2,
    ),
    { headers: { "Content-Type": "application/json" } },
  );
