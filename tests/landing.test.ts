/**
 * Home page samples and prices. The scroll section shows scores for two sample
 * resumes, and its copy describes what the grader finds in them, so a grader
 * change that breaks the story should fail here rather than on the live page.
 */
import { analyzeResume } from '../lib/ats/ats-score';
import { strongResume, weakResume, letter } from '../components/landing/sample-data';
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

check('yearly saving matches the prices (33%)', tiers.YEARLY_SAVING_PERCENT === 33);
check('yearly price divides into a whole monthly price', Number.isInteger(tiers.PRO_PRICE_YEARLY / 12));

console.log(failures === 0 ? '\nAll landing checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
