// components/AppShell.tsx
"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/layout/navbar/Navbar";
import Footer from "@/components/layout/footer/Footer";
import AOSWrapper from "@/components/animation/AOSWrapper";
import ChatbotPortal from "@/components/chatbot/ChatBotPortal";

type Props = {
  children: React.ReactNode;
};

const AppShell: React.FC<Props> = ({ children }) => {
  const pathname = usePathname();

    const isInfoPage =
        pathname === "/info" ||
        pathname === "/paskelabyrint" ||
        pathname === "/meloyverse" ||
        pathname === "/oversikt" ||
        pathname.startsWith("/reiseguide");
  const hideFooter =
    pathname.startsWith("/stillefjerding") || pathname.startsWith("/ferga") || pathname.startsWith("/admin");
  const hideChatbot = pathname.startsWith("/stillefjerding") || pathname.startsWith("/admin");
  if (isInfoPage) {
    return <>{children}</>;
  }

  return (
    <>
      <Navbar />
      <AOSWrapper>{children}</AOSWrapper>
      {!hideFooter && <Footer />}
      {!hideChatbot && <ChatbotPortal />}
    </>
  );
};

export default AppShell;
