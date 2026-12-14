import { createContext, useContext, type AnchorHTMLAttributes, type ComponentType, type ReactNode } from "react";

export type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

const DefaultLink = ({ href, ...rest }: LinkProps) => {
  const external = /^https?:\/\//.test(href);
  return <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest} />;
};

const LinkContext = createContext<ComponentType<LinkProps>>(DefaultLink);

/** Hand mel-UI your router's link (e.g. `next/link`), so every link in it navigates client side. */
export function LinkProvider({ link, children }: { link: ComponentType<LinkProps>; children: ReactNode }) {
  return <LinkContext.Provider value={link}>{children}</LinkContext.Provider>;
}

export const useLink = () => useContext(LinkContext);
