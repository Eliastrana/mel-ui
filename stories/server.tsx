import { useEffect, useState, type ReactNode } from "react";

/** Some pages sections are Next.js server components: they fetch before drawing. This does that step in the browser. */
export function Server({ component, props = {} }: { component: (props: any) => Promise<ReactNode> | ReactNode; props?: Record<string, unknown> }) {
  const [node, setNode] = useState<ReactNode>(null);
  useEffect(() => {
    let live = true;
    Promise.resolve(component(props)).then((n) => live && setNode(n));
    return () => void (live = false);
  }, [component]);
  return <>{node}</>;
}
