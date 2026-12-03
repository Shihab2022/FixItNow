/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { USER_PROFILE, DROPDOWN_MENU_ITEMS } from "@/mock/dropdownConfig";
import { logout } from "@/service/auth";
import { useTheme } from "@/components/theme/ThemeProvider";

const ProfileDropdown = ({ user }: { user: any }) => {
  const [isOpen, setIsOpen] = useState(false);
  const { theme, toggleTheme, mounted } = useTheme();
  const isDarkMode = mounted && theme === "dark";
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <div
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative h-10 w-10 cursor-pointer overflow-hidden rounded-full border border-slate-200 dark:border-slate-700"
      >
        <Image
          src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop"
          alt="Avatar"
          fill
          className="rounded-full object-cover"
        />
      </div>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900">
          <div className="p-2">
            <div className="flex items-center space-x-2 rounded-xl bg-slate-100 p-2.5 text-sm dark:bg-slate-800/80">
              <Image
                className="h-8 w-8 rounded-full"
                src={USER_PROFILE.avatarUrl}
                alt={user?.name || "User"}
                width={32}
                height={32}
              />
              <div className="min-w-0 text-sm">
                <div className="truncate font-medium text-slate-900 dark:text-white">
                  {user?.name || "User"}
                </div>
                <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {user?.email ? `${user.email.slice(0, 18)}...` : ""}
                </div>
              </div>
              {user?.role && (
                <span className="ms-auto rounded-md border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-xs font-medium text-blue-700 dark:border-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
                  {user.role}
                </span>
              )}
            </div>
          </div>

          <ul className="px-2 pb-2 text-sm font-medium text-slate-700 dark:text-slate-200">
            {DROPDOWN_MENU_ITEMS.map((item) => {
              const IconComponent = item.icon;

              return (
                <li
                  key={item.id}
                  className={`${
                    item.hasDividerTop
                      ? "mt-1.5 border-t border-slate-200 pt-1.5 dark:border-slate-800"
                      : ""
                  }`}
                >
                  <div
                    className={`flex w-full items-center justify-between rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800 ${
                      item.isDanger
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-slate-700 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white"
                    }`}
                  >
                    <Link
                      href={item.path}
                      className="inline-flex w-full items-center"
                      onClick={() => {
                        if (item.id === "signout") {
                          logout();
                        }

                        setIsOpen(false);
                      }}
                    >
                      <IconComponent className="me-1.5 h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                    {item.hasToggle && (
                      <label className="ms-auto inline-flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          checked={isDarkMode}
                          onChange={toggleTheme}
                          className="peer sr-only"
                        />
                        <div className="peer relative h-5 w-9 rounded-full bg-slate-300 after:absolute after:inset-s-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full peer-focus:outline-none dark:bg-slate-700" />
                        <span className="sr-only">Toggle dark mode</span>
                      </label>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

export default ProfileDropdown;
