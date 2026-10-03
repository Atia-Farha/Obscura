import React from "react";

const Container = ({ children }) => {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-2 sm:px-4 lg:px-6">
      {children}
    </div>
  );
};

export default Container;
