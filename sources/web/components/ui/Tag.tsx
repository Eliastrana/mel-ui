"use client";

import React from "react";

type TagProps = {
  children: React.ReactNode;
  className?: string;
};

export default function Tag({ children, className = "" }: TagProps) {
  return (
    <span
      className={[
        "inline-flex self-start w-fit",
        "bg-[#d9ece4] text-xs px-2 py-1 rounded-lg text-black",
        className,
      ].join(" ")}
    >
      {children}
    </span>
  );
}
