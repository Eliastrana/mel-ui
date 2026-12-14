import { createClient } from "@sanity/client";

const projectId = process.env.EXPO_PUBLIC_SANITY_PROJECT_ID!;
const dataset = process.env.EXPO_PUBLIC_SANITY_DATASET!;
const apiVersion = process.env.EXPO_PUBLIC_SANITY_API_VERSION ?? "2024-01-01";

export const sanityClient = createClient({
    projectId,
    dataset,
    apiVersion,
    useCdn: true,
});

/** Reads straight from the API, never the CDN, so a deleted document is gone at once. */
export const sanityLive = createClient({ projectId, dataset, apiVersion, useCdn: false });

export default sanityClient;
