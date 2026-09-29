"use client";

import { Bell, Search, Menu } from "lucide-react";
import Container from "./layouts/Container";

const Header = () => {
  return (
    <header className="sticky top-0 z-50 bg-[#0f0e17]/50">
      <Container>
        <div className="flex h-[72px] items-center justify-between border-b border-[#302e40] bg-background/50 px-4 sm:px-6 lg:px-8">
          {/* Left */}
          <div>
            <h1 className="text-[20px] font-bold tracking-[-0.5px] font-bricolage text-primary sm:text-[22px]">
              Dashboard
            </h1>

            <p className="mt-0.5 text-[12px] lg:text-[14px] text-secondary">
              Manage and share your files securely.
            </p>
          </div>

          {/* Right */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Search */}
            <button
              type="button"
              className="hidden h-9 w-9 items-center justify-center rounded-md text-secondary transition hover:bg-tertiary hover:text-primary sm:flex"
            >
              <Search size={17} />
            </button>

            {/* Notification */}
            <button
              type="button"
              className="relative flex h-9 w-9 items-center justify-center rounded-md text-secondary transition hover:bg-tertiary hover:text-primary"
            >
              <Bell size={17} />

              <span className="absolute right-[8px] top-[7px] h-1.5 w-1.5 rounded-full bg-red-500" />
            </button>

            {/* Profile */}
            <button
              type="button"
              className="flex items-center gap-2 rounded-md p-1.5 transition hover:bg-[#211f30]"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-tertiary text-[11px] font-bold text-black">
                H
              </div>

              <div className="hidden text-left sm:block">
                <p className="text-[16px] font-medium text-primary">Hamim</p>

                <p className="text-[14px] text-secondary">Account</p>
              </div>
            </button>

            {/* Mobile menu */}
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-md text-secondary lg:hidden"
            >
              <Menu size={19} />
            </button>
          </div>
        </div>
      </Container>
    </header>
  );
};

export default Header;
