import type { Resume } from "@/types/resume";

/**
 * Made-up software engineer used by the home page's scroll section.
 *
 * Both resumes go through the real grader (see app/page.tsx), so the scores and
 * bars on the page are what Shortlist would actually give them. If you edit the
 * text here, the numbers follow.
 */

const bullets = (...lines: string[]) => lines.map((l) => `• ${l}`).join("\n");

const base = {
    fullName: "Nina Kovacs",
    email: "nina.kovacs@example.com",
    phone: "(512) 555-0142",
    location: "Austin, TX",
    website: "",
};

const education = [
    {
        id: "edu-1",
        institution: "Lakemont University",
        degree: "B.S.",
        fieldOfStudy: "Computer Science",
        startDate: "Aug 2017",
        endDate: "May 2021",
        current: false,
    },
];

export const weakResume: Resume = {
    id: "sample-weak",
    profile: {
        ...base,
        linkedin: "",
        jobTitle: "Software Engineer",
        summary: "Hard-working team player looking for a challenging role at a good company.",
    },
    experience: [
        {
            id: "job-1",
            company: "Harborline",
            title: "Software Engineer",
            location: "Austin, TX",
            startDate: "Jun 2023",
            endDate: "",
            current: true,
            description: bullets(
                "Responsible for the payments service",
                "Worked on improving API performance",
                "Helped the team move to Kubernetes",
                "Fixed bugs and wrote tests"
            ),
        },
        {
            id: "job-2",
            company: "Pinebox",
            title: "Junior Developer",
            location: "Austin, TX",
            startDate: "Jul 2021",
            endDate: "May 2023",
            current: false,
            description: bullets(
                "Worked on the checkout page",
                "Helped with dashboards for other teams",
                "Was involved in code reviews"
            ),
        },
    ],
    leadership: [],
    projects: [],
    education,
    skills: [{ id: "skill-1", category: "Skills", skills: ["Python", "JavaScript", "SQL", "Teamwork"] }],
};

export const strongResume: Resume = {
    id: "sample-strong",
    profile: {
        ...base,
        linkedin: "linkedin.com/in/nina-k-sample",
        jobTitle: "Software Engineer",
        summary:
            "Software engineer with 4 years building payment and checkout systems in Python and TypeScript. Cut API latency 62% and shipped services handling 3M requests a day.",
    },
    experience: [
        {
            id: "job-1",
            company: "Harborline",
            title: "Software Engineer",
            location: "Austin, TX",
            startDate: "Jun 2023",
            endDate: "",
            current: true,
            description: bullets(
                "Rebuilt the payments service in Python, processing 3M requests a day with 99.95% uptime",
                "Cut p95 API latency 62% by adding Redis caching and rewriting 14 slow SQL queries",
                "Migrated 11 services to Kubernetes, reducing deploy time from 40 minutes to 6",
                "Raised test coverage from 48% to 91%, halving production bugs in two quarters"
            ),
        },
        {
            id: "job-2",
            company: "Pinebox",
            title: "Junior Developer",
            location: "Austin, TX",
            startDate: "Jul 2021",
            endDate: "May 2023",
            current: false,
            description: bullets(
                "Launched a React checkout page that lifted completed orders 18%",
                "Built 9 reporting dashboards used by 120 people across sales and support",
                "Reviewed 300+ pull requests and wrote the team's first review checklist"
            ),
        },
    ],
    leadership: [],
    projects: [],
    education,
    skills: [
        { id: "skill-1", category: "Languages", skills: ["Python", "TypeScript", "SQL", "Go"] },
        { id: "skill-2", category: "Tools", skills: ["React", "Redis", "PostgreSQL", "Kubernetes", "Docker", "AWS"] },
    ],
};

/** The letter's facts all come from `strongResume`. */
export const letter = {
    job: {
        title: "Software Engineer",
        company: "Tidewell",
        text: [
            { text: "You will own our " },
            { text: "payments platform", key: true },
            { text: " and improve " },
            { text: "API performance", key: true },
            { text: " at scale. Strong " },
            { text: "Python", key: true },
            { text: " and " },
            { text: "Kubernetes", key: true },
            { text: " required." },
        ] as { text: string; key?: boolean }[],
    },
    facts: ["Payments service, 3M requests a day", "API latency down 62%", "11 services moved to Kubernetes"],
    date: "Monday, January 4, 2027",
    paragraphs: [
        "Dear Tidewell team,",
        "You are looking for someone to own your payments platform. At Harborline I rebuilt the payments service in Python, and it now handles 3 million requests a day with 99.95% uptime.",
        "You also mention API performance. I cut our p95 latency by 62% by adding caching and rewriting 14 slow queries. I moved 11 services to Kubernetes too, which took deploys from 40 minutes to 6.",
        "I would like to bring that same care to Tidewell, and I am happy to walk through any of this work in detail.",
    ],
};
