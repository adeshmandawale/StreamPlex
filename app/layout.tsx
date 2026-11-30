import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StreamPlex",
  description: "Watch two videos at once with a movable, resizable floating player."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
