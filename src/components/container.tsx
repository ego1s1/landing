import type { ReactNode } from "react";

export default function Container({ children }: { children: ReactNode }) {
  return (
    <main className="flex w-full max-w-3xl flex-col gap-4 p-3 pb-20 sm:gap-5 sm:p-4 sm:pb-6 md:p-5 md:pb-6 mx-auto">
      {children}
    </main>
  );
}
