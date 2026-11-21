import "./globals.css";

export const metadata = {
  title: "Xtreme Forge Coach",
  description: "Coach dashboard for Xtreme Forge athletes.",
  icons: { icon: "/logo.png", apple: "/logo.png" },
};

export const viewport = { themeColor: "#121212" };

// Restores the saved light/dark choice before first paint (default is dark).
const themeScript = `try{var t=localStorage.getItem("coach_theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <div id="root">{children}</div>
      </body>
    </html>
  );
}
