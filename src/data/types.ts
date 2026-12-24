export interface Project {
  id: string;
  title: string;
  period: string;
  tech: string[];
  summary: string;
  points: string[];
  /** Left out when there is no page a visitor can open. */
  repoUrl?: string;
  demoUrl?: string;
}

export interface SkillGroup {
  id: string;
  name: string;
  items: string[];
}

export interface Experience {
  id: string;
  organization: string;
  role: string;
  period: string;
  summary: string;
  points: string[];
  repoUrl?: string;
}

export interface Achievement {
  id: string;
  title: string;
  period: string;
  summary: string;
}
