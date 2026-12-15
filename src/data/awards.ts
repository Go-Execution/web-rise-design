export interface AwardRow {
  id: string;
  recognition: string;
  organization: string;
  project: string;
  year: string;
  previewImage: string;
  badgeColor: string;
}

export const awards: AwardRow[] = [
  {
    id: "aw-01",
    recognition: "Website of the Day",
    organization: "CSS Design Awards",
    project: "Vael Clinical Skin",
    year: "2026",
    previewImage: "/projects/project-01.svg",
    badgeColor: "#246BFD",
  },
  {
    id: "aw-02",
    recognition: "Honourable Mention",
    organization: "Awwwards",
    project: "Web Rise Design",
    year: "2026",
    previewImage: "/projects/project-02.svg",
    badgeColor: "#38D9FF",
  },
  {
    id: "aw-03",
    recognition: "UI / UX Innovation",
    organization: "CSS Design Awards",
    project: "Solis Architectural",
    year: "2026",
    previewImage: "/projects/project-03.svg",
    badgeColor: "#7C3AED",
  },
  {
    id: "aw-04",
    recognition: "Best Commerce Build",
    organization: "Digital Craft Index",
    project: "Kinetix Forged",
    year: "2025",
    previewImage: "/projects/project-04.svg",
    badgeColor: "#246BFD",
  },
];
