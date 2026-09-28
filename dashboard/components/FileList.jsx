"use client";

import {
  File,
  X,
  FileText,
  Image as ImageIcon,
  FileArchive,
} from "lucide-react";

const FileList = ({ files, setFiles }) => {
  if (!files.length) {
    return null;
  }

  const removeFile = (index) => {
    setFiles((previousFiles) =>
      previousFiles.filter((_, fileIndex) => fileIndex !== index)
    );
  };

  const getFileIcon = (file) => {
    if (file.type.startsWith("image/")) {
      return <ImageIcon size={17} />;
    }

    if (
      file.type.includes("zip") ||
      file.type.includes("rar") ||
      file.type.includes("compressed")
    ) {
      return <FileArchive size={17} />;
    }

    if (
      file.type.includes("pdf") ||
      file.type.includes("text") ||
      file.type.includes("document")
    ) {
      return <FileText size={17} />;
    }

    return <File size={17} />;
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) {
      return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const totalSize = files.reduce(
    (total, file) => total + file.size,
    0
  );

  const totalMB = totalSize / (1024 * 1024);

  return (
    <div className="mt-7">

      {/* Header */}
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-[13px] font-semibold text-primary">
            Selected files
          </h3>

          <p className="mt-0.5 text-[10px] text-secondary">
            {files.length}{" "}
            {files.length === 1 ? "file" : "files"} selected
          </p>
        </div>

        <p
          className={`text-[11px] ${
            totalMB > 250
              ? "text-red-400"
              : "text-secondary"
          }`}
        >
          {totalMB.toFixed(2)} / 250 MB
        </p>
      </div>

      {/* Files */}
      <div className="space-y-2">
        {files.map((file, index) => (
          <div
            key={`${file.name}-${index}`}
            className="flex items-center justify-between rounded-md border border-[#343145] bg-[#151421] px-3 py-3"
          >
            {/* File info */}
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#211f30] text-tertiary">
                {getFileIcon(file)}
              </div>

              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium text-primary">
                  {file.name}
                </p>

                <p className="mt-0.5 text-[10px] text-secondary">
                  {formatSize(file.size)}
                </p>
              </div>
            </div>

            {/* Remove */}
            <button
              type="button"
              onClick={() => removeFile(index)}
              className="ml-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-secondary transition hover:bg-[#211f30] hover:text-red-400"
            >
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FileList;