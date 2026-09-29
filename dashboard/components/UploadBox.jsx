"use client";

import { useCallback, useState } from "react";
import { Upload, FolderOpen } from "lucide-react";

const UploadBox = ({ files, setFiles }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = useCallback(
    (selectedFiles) => {
      const newFiles = Array.from(selectedFiles);

      setFiles((previousFiles) => [
        ...previousFiles,
        ...newFiles,
      ]);
    },
    [setFiles]
  );

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);

    if (event.dataTransfer.files) {
      handleFiles(event.dataTransfer.files);
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleInputChange = (event) => {
    if (event.target.files) {
      handleFiles(event.target.files);
    }
  };

  return (
    <div>
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`relative flex flex-col items-center justify-center rounded-xl border border-dashed px-5 py-7 transition ${
          isDragging
            ? "border-tertiary bg-tertiary/5"
            : "border-[#343145] bg-[#151421] hover:border-[#55506d]"
        }`}
      >
        {/* Icon */}
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#211f30]">
          <Upload
            size={22}
            className="text-tertiary"
          />
        </div>

        {/* Text */}
        <h3 className="mt-3 text-[16px] font-semibold text-primary">
          {isDragging
            ? "Drop your files here"
            : "Upload your files"}
        </h3>

        <p className="mt-1 max-w-[350px] text-center text-[14px] leading-5 text-secondary">
          Drag and drop multiple files here, or choose files
          from your device.
        </p>

        {/* Browse */}
        <label
          htmlFor="file-upload"
          className="mt-3 flex cursor-pointer items-center gap-2 rounded-md border border-[#343145] bg-[#211f30] px-4 py-2 text-[14px] font-medium text-primary transition hover:border-[#817a9e]"
        >
          <FolderOpen size={15} />
          Browse files
        </label>

        <input
          id="file-upload"
          type="file"
          multiple
          onChange={handleInputChange}
          className="hidden"
        />

        {/* Limit */}
        <p className="mt-2 text-[14px] text-secondary">
          Maximum total size: 250 MB
        </p>
      </div>
    </div>
  );
};

export default UploadBox;