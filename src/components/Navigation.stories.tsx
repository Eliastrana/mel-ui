import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type MouseEvent } from "react";
import { LinkProvider, type LinkProps } from "../utils/link";
import { NavPill, TabNav, ThemeToggle } from "./Navigation";

const meta: Meta = { title: "Design system/Navigation/Menus" };
export default meta;
type Story = StoryObj;

/** Stands in for a router: clicking changes the current item without leaving the page. */
function useFakeRouter(start: string) {
  const [at, setAt] = useState(start);
  const link = ({ href, onClick, ...rest }: LinkProps) => (
    <a href={href} {...rest} onClick={(e: MouseEvent<HTMLAnchorElement>) => { e.preventDefault(); setAt(href); onClick?.(e); }} />
  );
  return { at, link };
}

export const SiteMenu: Story = {
  name: "Site menu",
  render: function Render() {
    const { at, link } = useFakeRouter("/");
    return (
      <LinkProvider link={link}>
        <div className="rounded-3xl bg-gradient-to-br from-sea-200 to-sea-400 p-8 dark:from-sea-900 dark:to-sea-700">
          <NavPill current={at} items={[{ href: "/", label: "Hjem" }, { href: "/nyheter", label: "Nyheter" }, { href: "/turisme", label: "Turisme" }, { href: "/lokalinfo", label: "Lokalinfo" }, { href: "/marked", label: "Marked" }]} />
        </div>
      </LinkProvider>
    );
  },
};

export const Tabs: Story = {
  render: function Render() {
    const { at, link } = useFakeRouter("/billetter");
    return (
      <LinkProvider link={link}>
        <TabNav current={at} items={[{ href: "/billetter", label: "Billetter" }, { href: "/brukere", label: "Brukere" }, { href: "/bruk", label: "Bruk" }]} />
      </LinkProvider>
    );
  },
};

export const Theme: Story = {
  name: "Theme toggle",
  render: function Render() {
    const [dark, setDark] = useState(false);
    return <ThemeToggle dark={dark} onChange={setDark} />;
  },
};
