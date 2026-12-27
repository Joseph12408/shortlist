import { analyzeResume } from "@/lib/ats/ats-score";
import type { Resume } from "@/types/resume";
import { CoverLetterWriter } from "./cover-letter-writer";
import { LiveReview } from "./live-review";
import { ResumeCompare } from "./resume-compare";
import { strongResume, weakResume } from "./sample-data";
import type { SampleScore } from "./score-parts";
import { ScrollStage } from "./scroll-stage";

/** Runs a sample through the same grader customers get. */
export function gradeSample(resume: Resume): SampleScore {
    const result = analyzeResume(resume, "");
    return {
        overall: result.overallScore,
        categories: Object.values(result.categoryScores).map(({ name, score, maxScore }) => ({ name, score, maxScore })),
    };
}

/** The pinned scroll section: optimize, review, cover letter. */
export function ProductTour() {
    const weak = gradeSample(weakResume);
    const strong = gradeSample(strongResume);

    return (
        <ScrollStage
            steps={[
                {
                    id: "features",
                    label: "Optimize",
                    title: "Turn a weak resume into a strong one.",
                    text: "Shortlist rewrites vague bullets into clear results, using what you tell it about your work.",
                    points: [
                        "Every bullet opens with what you did",
                        "It's told never to invent numbers or skills",
                        "Edit anything before you send it",
                    ],
                    pro: true,
                    display: <ResumeCompare weak={weak} strong={strong} />,
                },
                {
                    id: "how-it-works",
                    label: "Review",
                    title: "See what's costing you points.",
                    text: "Upload your resume and get a score out of 100 across five areas, with the biggest problems first.",
                    points: [
                        "A fixed 100-point rubric, not a chatbot's opinion",
                        "Your top 3 fixes are free",
                        "Paste a job post to check your keywords",
                    ],
                    display: <LiveReview score={weak} />,
                },
                {
                    label: "Cover letter",
                    title: "A cover letter written for the job.",
                    text: "Give Shortlist the job post and it drafts a letter from your real experience.",
                    points: [
                        "Built from the resume you already have",
                        "Answers what the job post asks for",
                        "Edit any line, then download it",
                    ],
                    pro: true,
                    display: <CoverLetterWriter />,
                },
            ]}
        />
    );
}
