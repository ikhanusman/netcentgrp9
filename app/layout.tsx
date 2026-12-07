import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/figtree";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { SpaceOpsProvider } from "@/components/SpaceOpsProvider";

export const metadata: Metadata = {
  title: "NWU SpaceOps | Northwest University, Kano Classroom Allocation",
  description:
    "Classroom booking, timetable allocation, and conflict resolution platform for Northwest University, Kano across Main Campus and City Campus.",
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('nwu-spaceops-theme');
    var theme = stored === 'dark' || stored === 'light' ? stored : 'light';
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <SpaceOpsProvider>{children}</SpaceOpsProvider>
      </body>
    </html>
  );
}
