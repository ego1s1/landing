import { Briefcase } from "lucide-react";
import { Card } from "@/components/ui/card";

interface Role {
  title: string;
  company: string;
  dates: string;
  meta: string;
  color: string;
  upcoming?: boolean;
  points: string[];
}

const ROLES: Role[] = [
  {
    title: "Software Engineer Intern",
    company: "Honeywell Aerospace",
    dates: "Upcoming · 2026",
    meta: "",
    color: "var(--th-yellow)",
    upcoming: true,
    points: ["Starts soon, where the standards are stricter and the firmware has to be right the first time."],
  },
  {
    title: "IT Intern",
    company: "Kotak Life Insurance",
    dates: "Dec 2025 — Feb 2026",
    meta: "Mumbai · on-site · 3 mos",
    color: "var(--th-cyan)",
    points: [
      "Built a document vault with Next.js, Flask, PostgreSQL, and Docker for the IT Apps team.",
      "Redis workers index each file, so search matches meaning instead of just words.",
      "Role based access and clean APIs keep it safe to ship inside the enterprise.",
    ],
  },
  {
    title: "Software Engineer Intern",
    company: "Awkward Studio",
    dates: "Oct 2025 — Jan 2026",
    meta: "Remote · 4 mos",
    color: "var(--th-purple)",
    points: [
      "Worked across client projects on the frontend and the backend.",
      "Shipped fixes fast and iterated with real users giving feedback.",
    ],
  },
  {
    title: "Training Intern",
    company: "RDCIS, SAIL (C&IT)",
    dates: "May — Jun 2025",
    meta: "Ranchi · 2 mos",
    color: "var(--th-green)",
    points: [
      "Built gate entry for plant employees with a central database and automatic sign in and sign out tracking.",
      "First production system. Boring and reliable beats clever.",
    ],
  },
];

export default function WorkExperienceSection() {
  return (
    <Card
      id="experience"
      title="ls ~/experience/"
      shortTitle="EXP"
      nerdIcon="󰌢"
      icon={<Briefcase className="size-4" />}
      contentClassName="!p-0 font-mono overflow-hidden"
    >
      <div className="relative bg-[var(--th-bg)] px-4 py-3 sm:px-5">
        <span aria-hidden className="absolute top-5 bottom-5 left-[19px] w-px bg-[var(--th-border-subtle)]/25 sm:left-[23px]" />
        <div className="flex flex-col gap-4">
          {ROLES.map((role) => (
            <div key={`${role.title}-${role.company}`} className="relative flex gap-3">
              <span
                aria-hidden
                className="z-10 mt-1.5 size-2.5 shrink-0 rounded-full ring-4 ring-[var(--th-bg)]"
                style={
                  role.upcoming
                    ? { border: `2px solid ${role.color}`, backgroundColor: "var(--th-bg)" }
                    : { backgroundColor: role.color }
                }
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="min-w-0 text-[0.875rem] leading-tight">
                    <span className="text-[1rem] font-bold text-[var(--th-text)]">{role.title}</span>{" "}
                    <span className="font-semibold text-[var(--th-accent)]">@ {role.company}</span>
                  </p>
                  <span
                    className={`shrink-0 rounded border px-1.5 py-px text-[0.6875rem] font-bold tabular-nums ${
                      role.upcoming ? "border-[var(--th-yellow)]/50 text-[var(--th-yellow)]" : "border-[var(--th-border-subtle)]/40 text-[var(--th-cyan)]"
                    } bg-[var(--th-surface)]`}
                  >
                    {role.dates}
                  </span>
                </div>
                {role.meta && <p className="mt-0.5 text-[0.75rem] text-[var(--th-text-muted)]">{role.meta}</p>}
                <ul className="mt-1.5 space-y-1">
                  {role.points.map((point) => (
                    <li key={point} className="flex gap-1.5 text-[0.875rem] leading-6 text-[var(--th-text-muted)]">
                      <span className="shrink-0" style={{ color: role.color }}>▸</span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
