import { lazy, Suspense, type ComponentType } from "react";

export default function dynamic(load: () => Promise<any>, options?: { loading?: ComponentType }) {
  const Inner = lazy(async () => {
    const m = await load();
    return { default: m.default ?? m };
  });
  const Loading = options?.loading;
  return function Dynamic(props: any) {
    return (
      <Suspense fallback={Loading ? <Loading /> : null}>
        <Inner {...props} />
      </Suspense>
    );
  };
}
