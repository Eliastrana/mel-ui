/** Nothing in this Storybook talks to a real server: requests get made-up answers, anything unknown gets an empty one. */
import { http } from "./data";

const real = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const match = http.find(([re]) => re.test(url));
  if (match) return Response.json(match[1]());
  if (/^(data:|blob:)/.test(url)) return real(input, init);
  const own = new URL(url, location.href).origin === location.origin && !/\/api\//.test(url);
  return own ? real(input, init) : Response.json({});
};
