"use client";

import Link from "next/link";
import { LayoutDashboard, Link2, Files, Settings } from "lucide-react";

const Sidebar = () => {
  return (
    <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 border-r border-[#302e40] bg-[#151421] lg:flex lg:flex-col">
      {/* Logo */}
      <div className="px-6 py-6">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-tertiary">
            <div className="h-1.5 w-1.5 rounded-full bg-tertiary" />
          </div>

          <span className="font-bricolage text-[15px] font-semibold text-primary">
            OBSCURA
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4">
        <p className="mb-3 px-3 text-[10px] font-medium uppercase tracking-[1.5px] text-[#67637d]">
          Workspace
        </p>

        <div className="space-y-1">
          {/* Dashboard */}
          <Link
            href="/"
            className="flex items-center gap-3 rounded-md bg-[#211f30] px-3 py-2.5 text-[13px] font-medium text-primary"
          >
            <LayoutDashboard size={17} />
            <span>Dashboard</span>
          </Link>

          {/* Links */}
          <Link
            href="#"
            className="flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] text-secondary transition hover:bg-[#211f30] hover:text-primary"
          >
            <Link2 size={17} />
            <span>My Links</span>
          </Link>

          {/* Files */}
          <Link
            href="#"
            className="flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] text-secondary transition hover:bg-[#211f30] hover:text-primary"
          >
            <Files size={17} />
            <span>Files</span>
          </Link>

          {/* Settings */}
          <Link
            href="#"
            className="flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] text-secondary transition hover:bg-[#211f30] hover:text-primary"
          >
            <Settings size={17} />
            <span>Settings</span>
          </Link>
        </div>
        {/* Bottom */}
        <div className="border-t border-[#302e40] pt-5">
          <div className="rounded-md bg-[#211f30] px-3 py-3">
            <p className="text-[16px] text-secondary">Storage</p>

            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#343145]">
              <div className="h-full w-[50%] rounded-full bg-tertiary" />
            </div>

            <p className="mt-2 text-[14px] text-primary">18% used</p>
          </div>
        </div>
      </nav>
    </aside>
  );
};

export default Sidebar;
