"use client";

import { Link2, Clock } from "lucide-react";

const LinkSettings = ({
  isUnlimited,
  setIsUnlimited,
  linkUses,
  setLinkUses,
  hours,
  setHours,
  minutes,
  setMinutes,
}) => {
  return (
    <div className="mt-5 border-t border-[#302e40] pt-5">

      <div className="grid grid-cols-1 gap-7 md:grid-cols-2">

        {/* ================= LINK USES ================= */}
        <div>
          <div className="flex items-center gap-2">
            <Link2
              size={16}
              className="text-tertiary"
            />

            <h3 className="text-[14px] font-bricolage font-semibold text-primary">
              Allowed Link Uses
            </h3>
          </div>

          <p className="mt-1 text-[14px] leading-5 text-secondary">
            Choose how many times this link can be opened.
          </p>

          {/* Options */}
          <div className="mt-4 grid grid-cols-2 gap-2">

            <button
              type="button"
              onClick={() => setIsUnlimited(true)}
              className={`rounded-md border px-3 py-2 text-[14px] transition ${
                isUnlimited
                  ? "border-tertiary bg-tertiary/10 text-primary"
                  : "border-[#343145] text-secondary hover:border-[#55506d]"
              }`}
            >
              Unlimited
            </button>

            <button
              type="button"
              onClick={() => setIsUnlimited(false)}
              className={`rounded-md border px-3 py-2 text-[14px] transition ${
                !isUnlimited
                  ? "border-tertiary bg-tertiary/10 text-primary"
                  : "border-[#343145] text-secondary hover:border-[#55506d]"
              }`}
            >
              Custom
            </button>
          </div>

          {/* Custom */}
          {!isUnlimited && (
            <input
              type="number"
              min="1"
              value={linkUses}
              onChange={(event) =>
                setLinkUses(event.target.value)
              }
              placeholder="Enter number of uses"
              className="mt-2 h-10 w-full rounded-md border border-[#343145] bg-[#211f30] px-3 text-[14px] text-primary outline-none placeholder:text-[#67637d] focus:border-[#817a9e]"
            />
          )}
        </div>

        {/* ================= EXPIRATION ================= */}
        <div>
          <div className="flex items-center gap-2">
            <Clock
              size={16}
              className="text-tertiary"
            />

            <h3 className="text-[14px] font-bricolage font-semibold text-primary">
              Expiration
            </h3>
          </div>

          <p className="mt-1 text-[14px] leading-5 text-secondary">
            Set how long this link should remain active.
            Maximum 12 hours.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2">

            {/* Hours */}
            <div>
              <input
                type="number"
                min="0"
                max="12"
                value={hours}
                onChange={(event) =>
                  setHours(event.target.value)
                }
                className="h-10 w-full rounded-md border border-[#343145] bg-[#211f30] px-3 text-[14px] text-primary outline-none focus:border-[#817a9e]"
              />

              <p className="mt-1 text-[14px] text-secondary">
                Hours
              </p>
            </div>

            {/* Minutes */}
            <div>
              <input
                type="number"
                min="0"
                max="59"
                value={minutes}
                onChange={(event) =>
                  setMinutes(event.target.value)
                }
                className="h-10 w-full rounded-md border border-[#343145] bg-[#211f30] px-3 text-[12px] text-primary outline-none focus:border-[#817a9e]"
              />

              <p className="mt-1 text-[14px] text-secondary">
                Minutes
              </p>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default LinkSettings;