/** A Sanity client that runs the real GROQ queries against the made-up documents. */
import { evaluate, parse } from "groq-js";
import { sanityDocs } from "./data";

export function createClient() {
  const fetch = async (query: string, params: Record<string, unknown> = {}) => {
    try {
      const value = await evaluate(parse(query, { params }), { dataset: sanityDocs, params });
      return await value.get();
    } catch (e) {
      console.warn("Fake Sanity could not run a query", e);
      return null;
    }
  };
  const client: any = { fetch, listen: () => ({ subscribe: () => ({ unsubscribe() {} }) }), withConfig: () => client, config: () => ({ projectId: "demo", dataset: "demo" }) };
  return client;
}
export default createClient;
