import { getCompany } from "@/lib/data";
import { Logo } from "./Logo";
import { HeaderNav } from "./HeaderNav";

export async function Header() {
  const company = await getCompany();
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-navy-900 focus:px-5 focus:py-3 focus:text-white"
      >
        Skip to main content
      </a>
      <div className="container-page flex h-[4.25rem] items-center justify-between gap-6">
        <Logo logo={company.logo} name={company.name} />
        <HeaderNav />
      </div>
    </header>
  );
}
