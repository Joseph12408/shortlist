import { analyzeResume } from "@/lib/ats/ats-score";
import type { Resume } from "@/types/resume";
import { LetterCards, LetterSheet } from "./cover-letter-writer";
import { ReviewCards } from "./live-review";
import { OptimizeCards } from "./resume-compare";
import { ResumeSheet } from "./resume-sheet";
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

/**
 * The pinned scroll section: one sheet of paper that is reviewed, optimized,
 * then cleared for a cover letter. Step order matters to ResumeSheet and
 * LetterSheet, which read the active step by number.
 */
export function ProductTour() {
    const weak = gradeSample(weakResume);
    const strong = gradeSample(strongResume);

    return (
        <ScrollStage
            paper={
                <>
                    <ResumeSheet />
                    <LetterSheet />
                </>
            }
            steps={[
                {
                    id: "features",
                    title: "See what's costing you points.",
                    text: "Upload your resume and get a score out of 100 across five areas, with the biggest problems first.",
                    points: [
                        "A fixed 100-point rubric, not a chatbot's opinion",
                        "Your top 3 fixes are free",
                        "Paste a job post to check your keywords",
                    ],
                    cards: <ReviewCards score={weak} />,
                },
                {
                    id: "how-it-works",
                    title: "Turn a weak resume into a strong one.",
                    text: "Shortlist rewrites vague bullets into clear results, using what you tell it about your work.",
                    points: [
                        "Every bullet opens with what you did",
                        "It's told never to invent numbers or skills",
                        "Edit anything before you send it",
                    ],
                    cards: <OptimizeCards weak={weak} strong={strong} />,
                },
                {
                    id: "cover-letters",
                    title: "A cover letter written for the job.",
                    text: "Give Shortlist the job post and it drafts a letter from your real experience.",
                    points: [
                        "Built from the resume you already have",
                        "Answers what the job post asks for",
                        "Edit any line, then download it",
                    ],
                    cards: <LetterCards />,
                },
            ]}
        />
    );
}
