// Source: CV (Oct 2026).
import type { Achievement, Experience } from "./types";

export const education = {
  organization: "Cairo University",
  degree: "Bachelor of Engineering, Computer Engineering",
  period: "Oct 2023 – present",
  summary: "Third-year student, CGPA 3.7 out of 4.0, graduating July 2028.",
  courses: ["Data Structures and Algorithms", "Database Systems", "Operating Systems", "Computer Architecture", "Microprocessors", "Logic Design", "Digital Electronics"],
};

export const experiences: Experience[] = [
  {
    id: "fawry",
    organization: "Fawry",
    role: "Software Engineer Intern",
    period: "Aug 2026 – present",
    summary: "Java and Spring Boot. Working on Fawry Labs, a platform where interns learn, complete hands-on tasks and get automated feedback.",
    points: [
      "REST API design, unit testing, JDBC and Maven",
      "Object-oriented design, SOLID and design patterns",
    ],
  },
  {
    id: "ldc",
    organization: "Link Datacenter",
    role: "Backend Developer Intern",
    period: "Jul – Oct 2026",
    summary: "Built an order management API in ASP.NET Core with CQRS, Clean Architecture, JWT authentication and Redis caching.",
    points: [
      "Customers, products, orders, stock, discounts and order status on EF Core",
      "Role-based access, central error handling and consistent API responses",
      "In-memory and Redis caching with explicit invalidation, plus localization",
    ],
    repoUrl: "https://github.com/MoslemAhmed1/OrderSystem",
  },
  {
    id: "nti",
    organization: "National Telecommunication Institute",
    role: "Machine Learning Intern",
    period: "Sep – Oct 2025",
    summary: "Built a network intrusion detection system on NSL-KDD that reached 99.91% multiclass accuracy.",
    points: [
      "Compared Random Forest, KNN and Gradient Boosting, with PCA and GMM",
      "Did the data cleaning, feature engineering and tuning in Python and Scikit-learn",
    ],
    repoUrl: "https://github.com/MoslemAhmed1/KDDIntrusionDetection",
  },
  {
    id: "efinance",
    organization: "e-Finance Investment Group",
    role: "Data & Technology Trainee",
    period: "Aug – Sep 2025",
    summary: "Studied database design, SQL, AI in fintech, cloud platforms and enterprise infrastructure.",
    points: [],
  },
];

export const achievements: Achievement[] = [
  {
    id: "ecpc",
    title: "ECPC Finalist",
    period: "Aug 2026",
    summary: "Egyptian Collegiate Programming Contest: 3rd of 30 teams at Cairo University and 9th of 300+ nationwide in the qualifiers.",
  },
  {
    id: "nasa",
    title: "NASA Space Apps Hackathon",
    period: "Oct 2025",
    summary: "Built Zeto, an exoplanet classifier, in a team of six within 24 hours.",
  },
];
