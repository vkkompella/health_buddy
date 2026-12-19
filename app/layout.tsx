import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata: Metadata = {
  title: "Health Buddy | Personal nutrition & health",
  description: "Check food labels, review your nutrition and explore a fictional health profile.",
  icons: { icon: "/favicon.svg" },
};
export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>
}
