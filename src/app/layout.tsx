import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { EcoBuyChatbot } from "@/components/chatbot/chatbot";

export const metadata: Metadata = {
  title: "ECO-Buy | Community Marketplace for Pre-Owned Goods",
  description:
    "Discover verified pre-owned treasures, buy sustainably from neighbors, and sell second-hand goods safely on ECO-Buy.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col antialiased">
        <AuthProvider>
          <CartProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <CartDrawer />
            <EcoBuyChatbot />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
