import { ANSWER_YES, PRESENT } from "../src/constants/answers.ts";
import type { Resume } from "../src/types/resume.ts";

export const sampleResume: Resume = {
  basics: {
    name: "Richard Sanchez",
    label: "Marketing Manager",
    phone: "+31 6 1234 5678",
    email: "richard.sanchez@example.com",
    summary:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
    location: { city: "Amsterdam" },
    custom: {
      driversLicense: ANSWER_YES,
      driversLicenseDetails: "B — Nederland",
    },
  },
  work: [
    {
      name: "Beacule Studio",
      position: "Marketing Manager & Specialist",
      startDate: "2020",
      endDate: PRESENT,
      highlights: [
        "Develop and execute comprehensive marketing strategies and campaigns.",
        "Lead, mentor, and manage a high-performing marketing team.",
        "Monitor brand consistency across marketing channels and materials.",
      ],
    },
    {
      name: "Faget Studio",
      position: "Marketing Manager & Specialist",
      startDate: "2018",
      endDate: "2020",
      highlights: [
        "Create and manage the marketing budget.",
        "Oversee all aspects of the marketing department.",
        "Identify emerging markets and market shifts.",
      ],
    },
    {
      name: "Studio Shodwe",
      position: "Marketing Manager & Specialist",
      startDate: "2016",
      endDate: "2018",
      highlights: [
        "Develop and manage social media strategy.",
        "Monitor and report on marketing performance.",
        "Mentor and lead a team of marketing professionals.",
      ],
    },
  ],
  education: [
    {
      institution: "Wardenia University",
      studyType: "Master of Business Management",
      endDate: "2021",
      custom: { diploma: ANSWER_YES },
    },
    {
      institution: "Wardenia University",
      studyType: "Bachelor of Business Management",
      endDate: "2019",
      custom: { diploma: ANSWER_YES },
    },
  ],
  skills: [
    { name: "Project Management" },
    { name: "Public Relations" },
    { name: "Teamwork" },
    { name: "Time Management" },
    { name: "Leadership" },
    { name: "Effective Communication" },
    { name: "Critical Thinking" },
    { name: "Digital Marketing" },
  ],
  languages: [
    { language: "English", custom: { level: 5 } },
    { language: "French", custom: { level: 4 } },
    { language: "German", custom: { level: 3 } },
    { language: "Spanish", custom: { level: 2 } },
  ],
  certificates: [
    { name: "Google Analytics", issuer: "Google", date: "2021" },
    { name: "HubSpot Inbound", issuer: "HubSpot", date: "2020" },
  ],
};
