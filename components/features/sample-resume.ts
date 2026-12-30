import type { Resume } from "@/types/resume";

/**
 * The resume the features page uploads, scores and optimizes.
 *
 * Shortlist is told never to invent facts, so this demo doesn't either: every
 * number and skill in the fixed version is already somewhere in the draft.
 * tests/landing.test.ts checks that. Scores come from the real grader, so if
 * you edit the text here, the numbers on the page follow.
 */

const bullets = (lines: string[]) => lines.map((l) => `• ${l}`).join("\n");

const details = {
    fullName: "Nina Kovacs",
    email: "nina.kovacs@example.com",
    phone: "(512) 555-0142",
    location: "Austin, TX",
    website: "",
    linkedin: "linkedin.com/in/nina-k-sample",
    jobTitle: "Software Engineer",
};

/** Each part of the page that gets fixed, as drafted and as rewritten. */
export const PARTS = {
    summary: {
        before: "Hard-working team player looking for a challenging software role at a good company.",
        after: "Software engineer who builds payment and checkout systems in Python and React. Cut API latency 62% and runs a service handling 3M requests a day.",
    },
    firstJob: {
        before: [
            "Was responsible for the payments service in Python, which does 3M requests a day",
            "Worked on API speed with Redis caching and got latency down 62%",
            "Helped the team deliver the move of 11 services over to Kubernetes",
            "Did a lot of testing, so coverage went from 48% to 91%",
        ],
        after: [
            "Managed the Python payments service, handling 3M requests a day",
            "Cut API latency 62% by adding Redis caching",
            "Delivered the move of 11 services to Kubernetes with the team",
            "Increased test coverage from 48% to 91%",
        ],
    },
    secondJob: {
        before: [
            "Worked on the checkout page in React and completed orders went up 18%",
            "Was in charge of making 9 dashboards for sales and support",
            "Took part in code reviews, 300+ pull requests in total",
        ],
        after: [
            "Improved the React checkout page, lifting completed orders 18%",
            "Built 9 dashboards for the sales and support teams",
            "Reviewed 300+ pull requests",
        ],
    },
    skills: {
        before: [{ category: "Skills", skills: ["Python", "JavaScript", "SQL", "Docker", "AWS", "PostgreSQL", "Git", "Teamwork"] }],
        after: [
            { category: "Languages", skills: ["Python", "JavaScript", "SQL"] },
            { category: "Tools", skills: ["React", "Redis", "Kubernetes", "Docker", "PostgreSQL", "AWS", "Git"] },
        ],
    },
};

export type PartId = keyof typeof PARTS;

/** The order the demo fixes things in, and what it says about each. */
export const FIXES: { id: PartId; problem: string; fixed: string }[] = [
    { id: "summary", problem: "Vague summary", fixed: "Specific summary" },
    { id: "firstJob", problem: "Wordy bullets", fixed: "Clear bullets" },
    { id: "secondJob", problem: "Weak openings", fixed: "Strong verbs" },
    { id: "skills", problem: "Skills in a pile", fixed: "Skills grouped" },
];

export const JOBS = [
    { id: "firstJob", title: "Software Engineer", company: "Harborline", startDate: "Jun 2023", endDate: "", current: true },
    { id: "secondJob", title: "Junior Developer", company: "Pinebox", startDate: "Jul 2021", endDate: "May 2023", current: false },
] as const;

export const SCHOOL = {
    id: "edu-1",
    institution: "Lakemont University",
    degree: "B.S.",
    fieldOfStudy: "Computer Science",
    startDate: "Aug 2017",
    endDate: "May 2021",
    current: false,
};

export const CONTACT = [details.location, details.phone, details.email, details.linkedin];
export const NAME = details.fullName;

/** The sample with some of its parts fixed. */
export function resumeWith(fixed: PartId[]): Resume {
    const pick = <K extends PartId>(id: K): (typeof PARTS)[K]["before"] => PARTS[id][fixed.includes(id) ? "after" : "before"];
    return {
        id: "sample-demo",
        profile: { ...details, summary: pick("summary") },
        experience: JOBS.map((job) => ({ ...job, location: "Austin, TX", description: bullets(pick(job.id)) })),
        leadership: [],
        projects: [],
        education: [SCHOOL],
        skills: pick("skills").map((group, i) => ({ id: `skill-${i}`, ...group })),
    };
}

/** What the cover letter step fills in, and the letter's text. */
export const LETTER = {
    jobTitle: "Software Engineer",
    company: "Tidewell",
    facts: ["Payments service, 3M requests a day", "API latency cut 62%", "Test coverage up to 91%"],
    paragraphs: [
        "At Harborline I manage the payments service in Python, which handles 3M requests a day. I would like to bring that work to Tidewell.",
        "I like finding out why something is slow and fixing it properly. Adding Redis caching cut our API latency 62%, and I raised test coverage from 48% to 91% along the way.",
        "Before that, at Pinebox, I improved a React checkout page and completed orders went up 18%. I would be glad to walk you through any of it.",
    ],
};
