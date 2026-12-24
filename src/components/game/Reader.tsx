import type { ReactNode, RefObject } from "react";
import { ABOUT, BUTTON, Links, Points, QUIET, SECTIONS, Tags } from "@/components/game/content";
import Stage from "@/components/game/Stage";
import { achievements, education, experiences } from "@/data/experience";
import { profile } from "@/data/profile";
import { hardwareProjects, softwareProjects } from "@/data/projects";
import { skills } from "@/data/skills";
import type { Project } from "@/data/types";

interface ReaderProps {
  main: RefObject<HTMLElement | null>;
  current: number;
  /** Adds classes while it is not yet known which layout fits. */
  className?: string;
  onOpen: (page: string) => void;
  onGo: (section: number) => void;
}

/** Projects with something to play, and the page that holds it. */
const PLAY: Record<string, { label: string; page: string }> = {
  gameboy: { label: "Play Pong", page: "play-pong" },
  pathfinding: { label: "Try the maze", page: "play-maze" },
};

const Card = ({ children }: { children: ReactNode }) => (
  <article className="border-4 border-primary bg-card p-4 text-primary">{children}</article>
);
const Title = ({ children, meta }: { children: ReactNode; meta?: string }) => (
  <>
    <h3 className="text-lg font-bold leading-snug">{children}</h3>
    {meta && <p className="text-sm">{meta}</p>}
  </>
);

/** Phones: everything is on the page to read, and he travels along in a strip below it. */
export default function Reader({ main, current, className = "", onOpen, onGo }: ReaderProps) {
  const projects = (list: Project[]) =>
    list.map((p) => (
      <Card key={p.id}>
        <Title meta={p.period}>{p.title}</Title>
        <p className="my-3">{p.summary}</p>
        <Tags items={p.tech} />
        <details className="mt-3">
          <summary className="cursor-pointer py-2 font-bold focus-visible:outline focus-visible:outline-4 focus-visible:outline-accent-primary">More details</summary>
          <Points items={p.points} />
        </details>
        {(PLAY[p.id] || p.repoUrl || p.demoUrl) && (
          <div className="mt-3 flex flex-wrap gap-3">
            {PLAY[p.id] && <button type="button" onClick={() => onOpen(PLAY[p.id].page)} className={BUTTON}>{PLAY[p.id].label}</button>}
            <Links title={p.title} repoUrl={p.repoUrl} demoUrl={p.demoUrl} big />
          </div>
        )}
      </Card>
    ));

  const link = `${QUIET} text-center`;
  const outside = { target: "_blank", rel: "noreferrer" };
  const content: Record<string, ReactNode> = {
    welcome: (
      <Card>
        <h1 id="welcome-title" className="font-pixel text-3xl leading-tight">{profile.name}</h1>
        <p className="mt-2 text-lg font-bold">{profile.role}</p>
        <p>{profile.study}</p>
        <p className="mt-3">
          Hi! I build software and hardware, from web backends and operating systems to processors and chips.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => onGo(4)} className={`${BUTTON} text-center`}>My projects</button>
          <button type="button" onClick={() => onGo(6)} className={link}>Contact me</button>
        </div>
      </Card>
    ),
    about: (
      <>
        <Card><p>{ABOUT}</p></Card>
        <Card>
          <Title meta={`${education.organization} · ${education.period}`}>{education.degree}</Title>
          <p className="mt-3">{education.summary}</p>
        </Card>
        {achievements.map((a) => (
          <Card key={a.id}>
            <Title meta={a.period}>{a.title}</Title>
            <p className="mt-3">{a.summary}</p>
          </Card>
        ))}
        <Card>
          <Title>Languages</Title>
          <p className="mt-1">{profile.languages.join(", ")}</p>
        </Card>
      </>
    ),
    experience: experiences.map((e) => (
      <Card key={e.id}>
        <Title meta={e.period}>{e.role}</Title>
        <p className="font-bold">{e.organization}</p>
        <p className="mt-3">{e.summary}</p>
        {e.points.length > 0 && <Points items={e.points} />}
        {e.repoUrl && <div className="mt-4"><Links title={e.organization} repoUrl={e.repoUrl} big /></div>}
      </Card>
    )),
    skills: skills.map((s) => (
      <Card key={s.id}>
        <Title>{s.name}</Title>
        <div className="mt-3"><Tags items={s.items} /></div>
      </Card>
    )),
    software: projects(softwareProjects),
    hardware: projects(hardwareProjects),
    contact: (
      <Card>
        <p>I&apos;m open to software and hardware internships, so let&apos;s talk.</p>
        <p className="mt-2 break-all font-bold">{profile.email}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <a href={`mailto:${profile.email}`} className={`${BUTTON} text-center`}>Email me</a>
          <a href={profile.cv} {...outside} className={link}>View CV</a>
          <a href={profile.linkedin} {...outside} className={link}>LinkedIn</a>
          <a href={profile.github} {...outside} className={link}>GitHub</a>
        </div>
        <button type="button" onClick={() => onGo(0)} className="mt-4 py-2 font-bold underline underline-offset-4">Back to the rooftop</button>
      </Card>
    ),
  };

  return (
    <div className={`flex min-h-0 flex-1 flex-col [@media(max-height:499px)]:flex-row-reverse ${className}`}>
      <main ref={main} tabIndex={-1} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain bg-base outline-none">
        {SECTIONS.map((s, i) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="mx-auto flex min-h-full max-w-2xl flex-col justify-center gap-4 px-4 py-6">
            {i > 0 && <h2 id={`${s.id}-title`} className="font-pixel text-2xl text-light">{s.title ?? s.name}</h2>}
            {content[s.id]}
          </section>
        ))}
      </main>
      <Stage
        section={current}
        className="h-[27%] shrink-0 border-t-4 border-primary [@media(max-height:499px)]:h-auto [@media(max-height:499px)]:w-[36%] [@media(max-height:499px)]:border-r-4 [@media(max-height:499px)]:border-t-0"
      />
    </div>
  );
}
