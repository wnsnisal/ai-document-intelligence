"use client";

import { Ellipsis } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

/** One line in the sidebar: a link, an optional status and a "⋯" menu. */
export function SidebarRow({
  href,
  icon,
  title,
  subtitle,
  status,
  menuItems,
}: {
  href: string;
  icon: ReactNode;
  title: string;
  subtitle?: string;
  status?: ReactNode;
  menuItems: ReactNode;
}) {
  const { setOpenMobile } = useSidebar();
  const isCurrent = usePathname() === href;

  return (
    <li
      className={cn(
        "flex items-center gap-2 rounded-md hover:bg-sidebar-accent",
        isCurrent && "bg-sidebar-accent font-medium",
      )}
    >
      <Link
        href={href}
        aria-current={isCurrent ? "page" : undefined}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-md py-1.5 pl-2 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"
        onClick={() => setOpenMobile(false)}
      >
        {icon}
        <span className="min-w-0">
          <span className="block truncate text-sm" title={title}>
            {title}
          </span>
          {subtitle && (
            <span className="block text-xs text-muted-foreground">{subtitle}</span>
          )}
        </span>
      </Link>
      {status}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${title}`}
            />
          }
        >
          <Ellipsis aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto">
          {menuItems}
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
