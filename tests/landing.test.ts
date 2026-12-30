/**
 * Home and features page samples, and prices. Both pages show scores for sample
 * resumes, and the copy describes what the grader finds in them, so a grader
 * change that breaks the story should fail here rather than on the live page.
 */
import { analyzeResume } from '../lib/ats/ats-score';
import { strongResume, weakResume, letter } from '../components/landing/sample-data';
import { FIXES, LETTER, PARTS, resumeWith } from '../components/features/sample-resume';
import * as tiers from '../lib/tiers';

let failures = 0;
function check(name: string, ok: boolean) {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
}

const weak = analyzeResume(weakResume, '');
const strong = analyzeResume(strongResume, '');
const categories = Object.values(weak.categoryScores);

check(`the optimized sample beats the weak one clearly (${weak.overallScore} to ${strong.overallScore})`, strong.overallScore - weak.overallScore >= 20);
check('the optimized sample would be called ready (85+)', strong.overallScore >= 85);
check('the weak sample still has room to improve (under 75)', weak.overallScore < 75);
check('five categories that add up to 100', categories.length === 5 && categories.reduce((n, c) => n + c.maxScore, 0) === 100);

const problems = weak.feedback.filter((f) => f.type !== 'success').map((f) => f.message).join('\n');
check('grader reports the missing numbers the page points at', /quantified/i.test(problems));
check('grader reports the weak wording the page points at', /Responsible for/.test(problems));
check('grader reports the short summary the page points at', /Summary is too short/i.test(problems));
check('grader reports the thin skills section the page points at', /Skills section/i.test(problems));

const resumeText = JSON.stringify(strongResume);
check('every number in the cover letter is on the resume', (letter.paragraphs.join(' ').replace(/3 million/g, '3M').match(/\d[\d.]*[%M]?/g) ?? []).every((n) => resumeText.includes(n.replace(/\.$/, ''))));

// Features page: one resume, graded as drafted and after each fix.
const steps = FIXES.map((_, i) => FIXES.slice(0, i + 1).map((f) => f.id));
const climb = [resumeWith([]), ...steps.map(resumeWith)].map((r) => analyzeResume(r, '').overallScore);
check(`the features demo's score climbs with every fix (${climb.join(', ')})`, climb.every((n, i) => i === 0 || n > climb[i - 1]));
check('the features demo starts at "Room to improve" and ends "Interview-ready"', climb[0] >= 50 && climb[0] < 80 && climb[climb.length - 1] >= 80);

const numbersIn = (text: string): string[] => text.match(/\d+/g) ?? [];
const draftText = JSON.stringify(resumeWith([]));
const fixedText = JSON.stringify(resumeWith(FIXES.map((f) => f.id)));
check('the features demo never adds a number the draft lacks', numbersIn(fixedText).every((n) => numbersIn(draftText).includes(n)));
check('the features demo never adds a skill the draft lacks', PARTS.skills.after.flatMap((g) => g.skills).every((s) => draftText.includes(s)));
check('every number in the features letter is on the resume', numbersIn([...LETTER.paragraphs, ...LETTER.facts].join(' ')).every((n) => numbersIn(fixedText).includes(n)));

check('yearly saving matches the prices (33%)', tiers.YEARLY_SAVING_PERCENT === 33);
check('yearly price divides into a whole monthly price', Number.isInteger(tiers.PRO_PRICE_YEARLY / 12));

console.log(failures === 0 ? '\nAll landing checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
