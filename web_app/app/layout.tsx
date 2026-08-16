import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MCP Control Center | Enterprise Model Context Protocol Platform",
  description: "End-to-End Model Context Protocol ecosystem with RBAC Authentication, Spring Boot microservices, Swagger documentation, and real-time security observability.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
