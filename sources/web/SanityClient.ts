// sanityClient.ts
import { createClient } from "@sanity/client";

const sanityClient = createClient({
  projectId: "xgkg5u87",
  dataset: "production",
  apiVersion: "2023-01-01",
  useCdn: true,
});

export default sanityClient;
