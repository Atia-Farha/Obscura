"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";

import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import UploadBox from "../components/UploadBox";
import FileList from "../components/FileList";
import LinkSettings from "../components/LinkSettings";
import Container from "@/components/layouts/Container";

const Dashboard = () => {
  const [files, setFiles] = useState([]);

  const [isUnlimited, setIsUnlimited] = useState(true);
  const [linkUses, setLinkUses] = useState("");

  const [hours, setHours] = useState(1);
  const [minutes, setMinutes] = useState(0);

  return (
    <section className="min-h-screen bg-[#0f0e17]">
      <div className="flex w-full min-h-screen">
        {/* Sidebar */}
        <Sidebar />

        {/* Main */}
        <main className="min-w-0 flex-1">
          {/* Header */}
          <Header />

          {/* Content */}
          <Container>
            <div className="mb-7 text-center">
              <h2 className="mt-2 text-[25px] font-bold tracking-[-0.8px] text-primary sm:text-[30px]">
                Create a secure link
              </h2>

              <p className="mt-1 mx-auto max-w-[550px] text-[12px] lg:text-[14px] leading-5 text-secondary">
                Upload your files, configure access settings, and generate a
                secure sharing link.
              </p>
            </div>

            {/* Main Card */}
            <div className="rounded-xl border border-[#302e40] bg-[#151421] p-3 sm:p-4 lg:p-5">
              {/* Upload heading */}
              <div className="mb-4 text-center sm:mb-6">
                <h3 className="text-[18px] font-semibold text-primary">
                  Upload files
                </h3>

                <p className="mt-1 text-[14px] text-secondary">
                  Add one or multiple files to create your sharing link.
                </p>
              </div>

              {/* Upload */}
              <UploadBox files={files} setFiles={setFiles} />

              {/* File list */}
              <FileList files={files} setFiles={setFiles} />

              {/* Settings */}
              <LinkSettings
                isUnlimited={isUnlimited}
                setIsUnlimited={setIsUnlimited}
                linkUses={linkUses}
                setLinkUses={setLinkUses}
                hours={hours}
                setHours={setHours}
                minutes={minutes}
                setMinutes={setMinutes}
              />

              {/* Generate */}
              <button
                type="button"
                disabled={!files.length}
                className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-md bg-tertiary text-[14px] font-medium text-black transition hover:bg-[#f5b77d] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ShieldCheck size={16} />
                Generate Link
              </button>

              {/* Security note */}
              <p className="mt-3 text-center text-[14px] text-secondary">
                Your files will be protected by your configured access settings.
              </p>
            </div>
          </Container>
        </main>
      </div>
    </section>
  );
};

export default Dashboard;
