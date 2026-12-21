import type { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D3DACD] bg-white px-6 py-10 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F7F8F5] text-[#526056]">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#1C241E]">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-[#526056]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
