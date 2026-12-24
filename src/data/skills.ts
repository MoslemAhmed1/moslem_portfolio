// Sources: CV (Oct 2026) for software, project work for hardware.
import type { SkillGroup } from "./types";

export const skills: SkillGroup[] = [
  { id: "languages", name: "Languages", items: ["C#", "C++", "C", "Java", "Python", "SQL", "JavaScript", "TypeScript"] },
  { id: "backend", name: "Backend", items: ["ASP.NET Core", "Spring Boot", "Node.js", "Express.js", "REST API design", "JWT", "PostgreSQL", "EF Core", "Redis"] },
  { id: "frontend", name: "Frontend", items: ["React", "Angular basics", "HTML", "CSS"] },
  { id: "hardware", name: "Digital design", items: ["Verilog", "VHDL", "FPGA", "RTL to GDS with LibreLane", "Computer architecture"] },
  { id: "embedded", name: "Embedded", items: ["STM32", "ARM Assembly", "Embedded C"] },
  { id: "tools", name: "Tools", items: ["Git", "GitHub", "Docker basics", "Swagger", "Linux"] },
];
