export interface PersonalInfo {
  name: string;
  title: string;
  description: string;
  email: string;
  github: string;
  linkedin: string;
  location: string;
  avatar: string;
}

export interface Education {
  degree: string;
  school: string;
  year: string;
}

export interface Experience {
  title: string;
  company: string;
  period: string;
  description: string;
  technologies: string[];
}

export interface Interest {
  name: string;
  description: string;
  icon: string;
}

export const personalInfo: PersonalInfo = {
  name: "Yunus Cem Özay",
  title: "Full Stack Developer",
  description:
    "I create modern web and mobile applications. Passionate about clean code and pixel-perfect designs.",
  email: "cemyunusozay@gmail.com",
  github: "cemozay",
  linkedin: "yunuscemozay",
  location: "İstanbul, Türkiye",
  avatar: "/images/profile/profile.png",
};

export const education: Education[] = [
  {
    degree: "Bachelor's Degree in Electrical Engineering",
    school: "Yildiz Technical University",
    year: "2021",
  },
  {
    degree: "High School Diploma",
    school: "Saint Benoît French High School",
    year: "2016 - 2021",
  },
];

export const experience: Experience[] = [
  {
    title: "Full Stack Developer",
    company: "Workcube Türkiye",
    period: "October 2023 - Present",
    description:
      "Full stack development using ColdFusion, MSSQL, PostgreSQL and Vue.js. Building scalable web and mobile applications, developing RESTful APIs and optimizing system performance and contributed to the development of Wappi mobile application.",
    technologies: [
      "ColdFusion",
      "Vue.js",
      "MSSQL",
      "PostgreSQL",
      "RESTful APIs",
      "Git",
      "Docker",
    ],
  },
  {
    title: "Junior Software Developer",
    company: "Workcube Türkiye",
    period: "February 2022 - September 2023",
    description:
      "Started as an intern and advanced to Junior Software Developer within three months. Worked on web application using ColdFusion and MSSQL.",
    technologies: ["ColdFusion", "MSSQL", "JavaScript", "HTML", "CSS", "Git"],
  },
];

export const interests: Interest[] = [
  {
    name: "Game Development",
    description:
      "Participated in IEEE Game Team and BUGLAB Tekmer and developed several hyper-casual mobile games using Unity and C#. Explored game mechanics, physics engines, animations, and UI/UX design for mobile platforms.",
    icon: "🎮",
  },
  {
    name: "Web Development",
    description:
      "Building modern, scalable web applications with cutting-edge technologies and best practices.",
    icon: "💻",
  },
  {
    name: "Mobile Development",
    description:
      "Developing cross-platform mobile applications with React Native and Expo, focusing on performance and user experience.",
    icon: "📱",
  },
  {
    name: "Gaming",
    description:
      "Passionate about playing video games and exploring new titles.",
    icon: "🕹️",
  },
  {
    name: "Movies & TV Series",
    description:
      "Big fan of movies and TV series. Created Moview, a social review platform for tracking and discussing content.",
    icon: "🎬",
  },
  {
    name: "Learning New Technologies",
    description:
      "Always eager to explore new technologies, improve system efficiency, and stay updated with industry trends.",
    icon: "🚀",
  },
];

export const languages = [
  {
    language: "Turkish",
    level: "Native Speaker",
  },
  {
    language: "English",
    level: "Proficient",
  },
  {
    language: "French",
    level: "Proficient",
  },
];
