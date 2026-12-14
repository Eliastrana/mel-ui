import { forwardRef } from "react";
import { action } from "storybook/actions";

/** Links report where they would go instead of leaving Storybook. */
const Link = forwardRef<HTMLAnchorElement, any>(function Link({ href, onClick, prefetch, replace, scroll, ...rest }, ref) {
  const to = typeof href === "string" ? href : href?.pathname;
  return (
    <a ref={ref} href={to} {...rest} onClick={(e) => { onClick?.(e); e.preventDefault(); action("navigate")(to); }} />
  );
});
export default Link;
