// What each floor says: its panel, and what every object on it opens.
import type { ReactNode } from "react";
import PathfindingDemo from "@/components/game/PathfindingDemo";
import PongDemo from "@/components/game/PongDemo";
import type { Scene } from "@/components/game/SceneCanvas";
import { achievements, education, experiences } from "@/data/experience";
import { profile } from "@/data/profile";
import { hardwareProjects, softwareProjects } from "@/data/projects";
import { skills } from "@/data/skills";
import type { Experience, Project } from "@/data/types";
import { drawBoard, drawCore, drawMetro, drawServers, drawWorkshop, liveBoard, liveCore, liveMetro, liveServers, liveWorkshop } from "@/game/depths";
import { drawRoom, drawRooftop, liveRoom, liveRooftop } from "@/game/scenes";

export const BUTTON =
  "inline-block border-2 border-primary bg-accent-highlight px-4 py-2 font-bold text-primary hover:bg-surface focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-accent-primary";
/** For the less important of two buttons. */
export const QUIET =
  "inline-block border-2 border-primary bg-surface px-4 py-2 font-bold text-primary hover:bg-accent-highlight focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-accent-primary";
const LINK =
  "font-bold underline underline-offset-4 hover:bg-accent-highlight focus-visible:outline focus-visible:outline-4 focus-visible:outline-accent-primary";

export interface Page {
  title: string;
  content: ReactNode;
  /** Slides up from the bottom instead of opening in the middle. */
  sheet?: boolean;
}

/** The short version of an object, shown on phones while he stands beside it. */
export interface Card {
  title: string;
  meta?: string;
  text?: string;
  tags?: string[];
  /** Something to play, and the page that holds it. */
  play?: { label: string; page: string };
}

export interface SectionInfo {
  id: string;
  /** Short name for the menu. */
  name: string;
  /** Heading, when it differs from the menu. */
  title?: string;
  scene: Scene;
  /** Objects on this floor, by the ids used in floorsFor. */
  spots: Record<string, { label: string; href?: string }>;
  /** Opens everything on this floor in one list. */
  all?: { label: string; page: string };
}

function Links({ title, repoUrl, demoUrl, big = false }: { title: string; repoUrl?: string; demoUrl?: string; big?: boolean }) {
  if (!repoUrl && !demoUrl) return null;
  const style = big ? BUTTON : LINK;
  return (
    <p className={`flex flex-wrap ${big ? "gap-3" : "mt-1 gap-4"}`}>
      {repoUrl && <a href={repoUrl} target="_blank" rel="noreferrer" className={style} aria-label={`${title} on GitHub`}>{big ? "View on GitHub" : "GitHub"}</a>}
      {demoUrl && <a href={demoUrl} target="_blank" rel="noreferrer" className={style} aria-label={`${title} live site`}>{big ? "Open the live site" : "Live site"}</a>}
    </p>
  );
}

function Entry({ title, meta, summary, repoUrl, demoUrl }: { title: string; meta: string; summary: string; repoUrl?: string; demoUrl?: string }) {
  return (
    <li className="border-t-2 border-primary/20 py-3 first:border-t-0 first:pt-0">
      <h4 className="font-bold">{title}</h4>
      <p className="text-sm">{meta}</p>
      <p className="mt-1">{summary}</p>
      <Links title={title} repoUrl={repoUrl} demoUrl={demoUrl} />
    </li>
  );
}

function Group({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 border-b-4 border-accent-primary pb-1 font-pixel text-lg">{name}</h3>
      {children}
    </section>
  );
}

const Columns = ({ children }: { children: ReactNode }) => <div className="grid gap-8 md:grid-cols-2">{children}</div>;
const Points = ({ items }: { items: string[] }) => (
  <ul className="mt-4 list-disc space-y-2 pl-5">{items.map((p) => <li key={p}>{p}</li>)}</ul>
);
export const Tags = ({ items }: { items: string[] }) => (
  <ul className="flex flex-wrap gap-2">{items.map((t) => <li key={t} className="border-2 border-primary bg-surface px-2 py-0.5 text-sm font-bold">{t}</li>)}</ul>
);

function projectPage(p: Project, demo?: ReactNode): Page {
  const text = (
    <div>
      <Tags items={p.tech} />
      <p className="mt-4 text-lg">{p.summary}</p>
      <Points items={p.points} />
      <div className="mt-6"><Links title={p.title} repoUrl={p.repoUrl} demoUrl={p.demoUrl} big /></div>
    </div>
  );
  return {
    title: p.title,
    content: (
      <>
        <p className="-mt-4 mb-4 font-bold">{p.period}</p>
        {demo ? <Columns>{text}{demo}</Columns> : text}
      </>
    ),
  };
}

const jobPage = (e: Experience): Page => ({
  title: e.role,
  content: (
    <>
      <p className="-mt-4 mb-4 font-bold">{e.organization} · {e.period}</p>
      <p className="text-lg">{e.summary}</p>
      {e.points.length > 0 && <Points items={e.points} />}
      <div className="mt-6"><Links title={e.organization} repoUrl={e.repoUrl} big /></div>
    </>
  ),
});

const projectList = (projects: Project[]) => (
  <ul>
    {projects.map((p) => (
      <Entry key={p.id} title={p.title} meta={`${p.tech.join(", ")} · ${p.period}`} summary={p.summary} repoUrl={p.repoUrl} demoUrl={p.demoUrl} />
    ))}
  </ul>
);

const skillPage = (title: string, ids: string[]): Page => ({
  title,
  content: (
    <div className="space-y-6">
      {skills.filter((s) => ids.includes(s.id)).map((s) => <Group key={s.id} name={s.name}><Tags items={s.items} /></Group>)}
    </div>
  ),
});

const allProjects: Page = {
  title: "All projects",
  content: (
    <Columns>
      <Group name="Software">{projectList(softwareProjects)}</Group>
      <Group name="Hardware">{projectList(hardwareProjects)}</Group>
    </Columns>
  ),
};

export const ABOUT =
  "I like building things. When an idea comes to mind, I want to be able to make it real, whether that takes a backend service, ARM Assembly or a chip layout.";

/** Which skill groups each workbench holds. */
const BENCHES = {
  "software-skills": ["languages", "backend", "frontend"],
  "hardware-skills": ["hardware", "embedded"],
  tools: ["tools"],
};

const DEMOS: Record<string, ReactNode> = { pathfinding: <PathfindingDemo />, gameboy: <PongDemo /> };

export const PAGES: Record<string, Page> = {
  laptop: {
    title: "About me",
    content: (
      <>
        <p className="text-lg">
          I study Computer Engineering at Cairo University, and I like problems where you have to understand the whole
          system. That has taken me from ARM Assembly and chip layout to backend services and machine learning.
        </p>
        <div className="mt-6"><Columns>
          <Group name="Interests"><ul className="space-y-1">{profile.interests.map((i) => <li key={i}>{i}</li>)}</ul></Group>
          <Group name="Languages"><ul className="space-y-1">{profile.languages.map((l) => <li key={l}>{l}</li>)}</ul></Group>
        </Columns></div>
      </>
    ),
  },
  wardrobe: {
    title: "Education and contests",
    content: (
      <Columns>
        <Group name={education.organization}>
          <p className="font-bold">{education.degree}</p>
          <p className="text-sm">{education.period}</p>
          <p className="my-3">{education.summary}</p>
          <Tags items={education.courses} />
        </Group>
        <Group name="Contests">
          <ul>{achievements.map((a) => <Entry key={a.id} title={a.title} meta={a.period} summary={a.summary} />)}</ul>
        </Group>
      </Columns>
    ),
  },
  ...Object.fromEntries(experiences.map((e) => [e.id, jobPage(e)])),
  "all-jobs": {
    title: "Experience",
    content: (
      <ul>{experiences.map((e) => <Entry key={e.id} title={e.role} meta={`${e.organization} · ${e.period}`} summary={e.summary} repoUrl={e.repoUrl} />)}</ul>
    ),
  },
  "software-skills": skillPage("Software skills", BENCHES["software-skills"]),
  "hardware-skills": skillPage("Hardware skills", BENCHES["hardware-skills"]),
  tools: skillPage("Tools", BENCHES.tools),
  "all-skills": skillPage("All skills", skills.map((s) => s.id)),
  ...Object.fromEntries([...softwareProjects, ...hardwareProjects].map((p) => [p.id, projectPage(p, DEMOS[p.id])])),
  "all-projects": allProjects,
  "play-pong": { title: "Pong", content: DEMOS.gameboy },
  "play-maze": { title: "Pathfinding", content: DEMOS.pathfinding },
};

/** Everything in one section, for the "See all" button on phones. */
const sheet = (title: string, pages: Page[]): Page => ({
  title,
  sheet: true,
  content: (
    <ul className="space-y-8">
      {pages.map((p) => (
        <li key={p.title} className="border-b-4 border-primary/20 pb-8 last:border-0 last:pb-0">
          <h3 className="mb-6 text-xl font-bold leading-tight">{p.title}</h3>
          {p.content}
        </li>
      ))}
    </ul>
  ),
});
Object.assign(PAGES, {
  "sheet-about": sheet("About me", [PAGES.laptop, PAGES.wardrobe]),
  "sheet-experience": sheet("Experience", experiences.map(jobPage)),
  "sheet-skills": { ...PAGES["all-skills"], sheet: true },
  "sheet-software": sheet("Software projects", softwareProjects.map((p) => projectPage(p))),
  "sheet-hardware": sheet("Hardware projects", hardwareProjects.map((p) => projectPage(p))),
});

/** The first few skills of each group on a bench; the rest are under "More details". */
const benchTags = (ids: string[]) =>
  skills.filter((s) => ids.includes(s.id)).flatMap((s) => s.items.slice(0, ids.length === 1 ? 6 : ids.length === 2 ? 4 : 3));

const PLAY: Record<string, Card["play"]> = {
  gameboy: { label: "Play Pong", page: "play-pong" },
  pathfinding: { label: "Try the maze", page: "play-maze" },
};

export const CARDS: Record<string, Card> = {
  laptop: { title: "What drives me", text: ABOUT },
  wardrobe: { title: education.degree, meta: `${education.organization} · ${education.period}`, text: education.summary },
  "software-skills": { title: "Software", tags: benchTags(BENCHES["software-skills"]) },
  "hardware-skills": { title: "Hardware", tags: benchTags(BENCHES["hardware-skills"]) },
  tools: { title: "Tools", tags: benchTags(BENCHES.tools) },
  ...Object.fromEntries(experiences.map((e) => [e.id, { title: e.role, meta: `${e.organization} · ${e.period}`, text: e.summary }])),
  ...Object.fromEntries([...softwareProjects, ...hardwareProjects].map((p) => [p.id, { title: p.title, meta: p.period, text: p.summary, play: PLAY[p.id] }])),
};

export const SECTIONS: SectionInfo[] = [
  { id: "welcome", name: "Welcome", scene: { draw: drawRooftop, live: liveRooftop }, spots: {} },
  {
    id: "about",
    name: "About",
    title: "About me",
    scene: { draw: drawRoom, live: liveRoom },
    spots: { laptop: { label: "About me" }, wardrobe: { label: "My education" } },
  },
  {
    id: "experience",
    name: "Experience",
    scene: { draw: drawMetro, live: liveMetro },
    spots: { fawry: { label: "Fawry" }, ldc: { label: "Link Datacenter" }, nti: { label: "NTI" }, efinance: { label: "e-Finance" } },
    all: { label: "See all jobs", page: "all-jobs" },
  },
  {
    id: "skills",
    name: "Skills",
    scene: { draw: drawWorkshop, live: liveWorkshop },
    spots: { "software-skills": { label: "Software" }, "hardware-skills": { label: "Hardware" }, tools: { label: "Tools" } },
    all: { label: "See all skills", page: "all-skills" },
  },
  {
    id: "software",
    name: "Software",
    title: "Software projects",
    scene: { draw: drawServers, live: liveServers },
    spots: { "os-scheduler": { label: "OS Scheduler" }, uniconnect: { label: "UniConnect" }, zeto: { label: "Zeto" }, pathfinding: { label: "Pathfinding" } },
    all: { label: "See all projects", page: "all-projects" },
  },
  {
    id: "hardware",
    name: "Hardware",
    title: "Hardware projects",
    scene: { draw: drawBoard, live: liveBoard },
    spots: {
      "convolution-accelerator": { label: "Accelerator" },
      "pipelined-processor": { label: "Processor" },
      gameboy: { label: "GameBoy" },
      "lane-follower": { label: "Lane car" },
      "fpga-alu": { label: "FPGA ALU" },
    },
    all: { label: "See all projects", page: "all-projects" },
  },
  {
    id: "contact",
    name: "Contact",
    scene: { draw: drawCore, live: liveCore },
    spots: {
      email: { label: "Email", href: `mailto:${profile.email}` },
      linkedin: { label: "LinkedIn", href: profile.linkedin },
      github: { label: "GitHub", href: profile.github },
      cv: { label: "My CV", href: profile.cv },
    },
  },
];

/** Objects that lead straight to another page. */
export const HREFS = Object.fromEntries(SECTIONS.flatMap((s) => Object.entries(s.spots).map(([id, spot]) => [id, spot.href])));
