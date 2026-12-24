import type { Metadata } from "next";
import { Nunito, Silkscreen } from "next/font/google";
import "./globals.css";

const silkscreen = Silkscreen({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-pixel",
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "Moslem Ahmed · Software and Hardware Engineer",
  description: "Computer Engineering student at Cairo University. Follow Moslem from a Cairo rooftop down into a chip to see his software and hardware projects.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${silkscreen.variable} ${nunito.variable} h-full`}>
      <body className="h-full overflow-hidden">{children}</body>
    </html>
  );
}
