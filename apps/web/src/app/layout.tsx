import "@fontsource-variable/manrope";
import "./style.css";
export const metadata = { title: "EduSpace · English Academy" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
