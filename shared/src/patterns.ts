import type { Answers, Question } from './quiz';
import { STUDENT_RESEARCH, findPathwayInsights, isPathwayAnswers } from './pathways';

export const COLLEGE_SOURCES = {
  ...STUDENT_RESEARCH,
  mit: { name: 'MIT', url: 'https://mitadmissions.org/apply/prepare/activities/', theme: 'Meaningful activities, genuine interests, and the context of work and family responsibilities.' },
  yale: { name: 'Yale', url: 'https://admissions.yale.edu/recommendation-letters', theme: 'Teachers’ specific observations of how a student thinks, learns, and contributes.' },
  stanford: { name: 'Stanford', url: 'https://admission.stanford.edu/apply/first-year/apply.html', theme: 'Learning outside class, activities, jobs, and family responsibilities.' },
  mitFit: { name: 'MIT · Advice for students', url: 'https://mitadmissions.org/apply/parents-educators/how-to-advise-students/', theme: 'Appropriate academic challenge, real interests, and quality over the number of activities.' },
} as const;
type SourceKey = keyof typeof COLLEGE_SOURCES;
export type PatternQuestion = Question & { section: string; source?: SourceKey };
const q = (id: string, title: string, section: string, labels: string[], source?: SourceKey, help?: string): PatternQuestion => ({
  id: 'p_' + id, title, section, source, help, options: labels.map((label, i) => ({ id: 'a' + i, label })),
});

// Original student questions informed by official prompts and guidance, not verbatim
// application questions. The pattern rules below are GapFinder's interpretations.
export const PATTERN_QUESTIONS: PatternQuestion[] = [
  { id: 'grade', title: 'What grade are you in?', section: 'About you', options: [6, 7, 8, 9, 10, 11, 12].map(g => ({ id: String(g), label: `${g}th grade` })) },
  q('classes', 'In the school subject you enjoy most, how does the work usually feel?', 'School', ['Usually too easy', 'Challenging, but I can keep up', 'Often too difficult', 'It depends on the topic'], 'mitFit'),
  q('options', 'Do you know which classes you could take next year in that subject?', 'School', ['Yes, I’ve talked with a teacher or counselor about them', 'I’ve looked at the choices, but haven’t discussed them', 'No, I haven’t checked yet', 'My school has few or no choices in that subject'], 'mitFit'),
  q('interest', 'In the past month, what have you learned about outside assigned schoolwork?', 'Interests', ['I’ve kept coming back to one topic', 'I’ve explored several different topics', 'I haven’t had time outside schoolwork', 'I haven’t found a topic I want to explore yet'], 'stanford', 'Books, videos, hobbies, and things you learn on your own all count.'),
  q('apply', 'What have you done with something you learned on your own?', 'Interests', ['Tried it in a project, activity, or real situation', 'Explained it to someone or discussed my own ideas', 'Mostly watched, read, or listened so far', 'I haven’t had a chance to use it yet'], 'stanford'),
  q('duration', 'How long have you regularly done your main activity outside class?', 'Activities', ['Less than three months', 'Three months to a year', 'More than a year', 'I don’t have a regular activity right now'], 'mit', 'Think of one sport, hobby, club, project, job, or responsibility at home.'),
  q('progress', 'Compared with a few months ago, what is different in that activity?', 'Activities', ['I can do something I couldn’t do before', 'I have a new responsibility or help others more', 'I mostly do the same things at the same level', 'I just started, or this doesn’t apply to me'], 'mit', 'Keep thinking about the same activity. Staying involved for enjoyment is okay too.'),
  q('feedback', 'In that activity, have you asked someone how you could improve?', 'Activities', ['Yes, and I tried their suggestions', 'Yes, but I haven’t tried their suggestions yet', 'No, I haven’t asked', 'This doesn’t apply to my activity'], 'mitFit'),
  q('community', 'Where do you spend the most time outside school and homework?', 'Your time', ['A sport, club, hobby, or personal project', 'Helping or caring for people at home', 'A paid job', 'It varies, or none of these fit'], 'stanford'),
  q('impact', 'In that activity or responsibility, what could you describe most easily?', 'Your time', ['My hours, tasks, or position', 'A specific time I helped someone', 'Something that changed because of what I did', 'I’m not sure how to describe it'], 'stanford'),
  q('teachers', 'What could the teacher who knows you best say about you?', 'Teachers and support', ['Mainly my grades and completed work', 'How I think, ask questions, or solve problems', 'How I work with or help other students', 'I’m not sure a teacher knows me well yet'], 'yale'),
  q('teacherhelp', 'This term, have you talked with a teacher about improving a piece of work?', 'Teachers and support', ['Yes, and we discussed my approach', 'Yes, but only briefly about the grade', 'No, I haven’t felt I needed to', 'No, I wasn’t sure what to ask or how to ask'], 'yale'),
  q('time', 'What would make a new activity or project difficult for you right now?', 'What fits your life', ['My schedule or responsibilities at home or work', 'Cost, transportation, or limited local options', 'Not knowing what to try or who to ask', 'Nothing major right now'], undefined, 'This helps us suggest something realistic. It isn’t scored.'),
];

export const PATTERN_AREAS = [
  { k: 'inquiry', title: 'Give an interest a small practical outlet' },
  { k: 'invisible', title: 'Recognize experience you already have' },
  { k: 'listening', title: 'Use feedback before adding more practice' },
  { k: 'transfer', title: 'Plan a next challenge in a subject you enjoy' },
  { k: 'perspective', title: 'Let a teacher see how you think' },
  { k: 'meaning', title: 'Find a next step within an existing activity' },
] as const;
export interface Insight {
  id: string; title: string; observation: string; why: string;
  evidence: { question: string; answer: string }[];
  step: string; source: SourceKey; sourceContext: string;
}
export const isPatternAnswers = (answers: Answers) => isPathwayAnswers(answers) || Object.keys(answers).some(k => k.startsWith('p_'));

export function findInsights(answers: Answers): Insight[] {
  if (isPathwayAnswers(answers)) return findPathwayInsights(answers);
  const A = answers, found: Insight[] = [];
  const evidence = (keys: string[]) => keys.flatMap(key => {
    const question = PATTERN_QUESTIONS.find(q => q.id === 'p_' + key);
    const answer = question?.options.find(o => o.id === A['p_' + key]);
    return question && answer ? [{ question: question.title, answer: answer.label }] : [];
  });
  const add = (id: typeof PATTERN_AREAS[number]['k'], keys: string[], observation: string, why: string, step: string, source: SourceKey, sourceContext: string) => {
    found.push({ id, title: PATTERN_AREAS.find(a => a.k === id)!.title, observation, why, evidence: evidence(keys), step, source, sourceContext });
  };
  if (A.p_interest === 'a0' && ['a2', 'a3'].includes(A.p_apply)) {
    add('inquiry', ['interest', 'apply'], 'You return to one topic, but haven’t yet had much chance to use what you learn.', 'You may not need a new interest. A small way to use this one could help you find what you enjoy about it and what you want to learn next.', 'Use one thing you learned in a small task: try a technique, solve a problem, make something, or explain an idea in your own words. Notice what you want to learn next.', 'stanford', 'Stanford asks about excitement for learning inside and outside class. Trying a small application of an interest is GapFinder’s suggestion, not a college requirement.');
  }
  if (['a1', 'a2'].includes(A.p_community) && ['a0', 'a3'].includes(A.p_impact)) {
    add('invisible', ['community', 'impact'], 'You spend time helping at home or working, but mainly describe the tasks or aren’t sure how to describe the experience.', 'The useful next step may be recognizing what you already contribute, rather than adding a club to fill a supposed gap.', 'Think of one recent day when someone relied on you. Write what you did, what responsibility it involved, and who it helped. Everyday examples count.', 'stanford', 'Stanford’s activity question explicitly includes jobs and family responsibilities. This finding concerns describing an existing contribution, not ranking it against clubs.');
  }
  const established = ['a1', 'a2'].includes(A.p_duration);
  if (established && A.p_progress === 'a2' && A.p_feedback === 'a1') {
    add('listening', ['duration', 'progress', 'feedback'], 'Your activity feels unchanged, and you have suggestions you haven’t tried yet.', 'Trying one specific piece of feedback may be more useful than putting in more hours or joining another activity.', 'Pick one suggestion you were given. Try it during your next practice or work session, then ask whether the change helped.', 'mitFit', 'MIT advises students to pursue meaningful interests with appropriate challenge and quality over quantity. Using feedback is our suggested practice, not an MIT scoring rule.');
  }
  if (A.p_classes === 'a0' && A.p_options === 'a2' && ['a0', 'a1'].includes(A.p_interest)) {
    add('transfer', ['classes', 'options', 'interest'], 'You enjoy learning outside class, but your favorite subject feels too easy and you haven’t checked next year’s choices.', 'Your interest may have outgrown the challenge in your current work. Planning a suitable next step could be more useful than adding unrelated activities.', 'Ask a teacher which next class or deeper project fits your current understanding. You can ask for a challenge within your current class too; you don’t need the hardest course available.', 'mitFit', 'MIT advises appropriate challenges in areas that interest students and recognizes differences in available opportunities. Our suggestion is to explore a fit, not maximize advanced classes.');
  }
  if (Number(A.grade) >= 10 && ['a0', 'a3'].includes(A.p_teachers) && ['a1', 'a2', 'a3'].includes(A.p_teacherhelp)) {
    add('perspective', ['teachers', 'teacherhelp', 'grade'], 'Your best-known teacher may mainly know your grades, and you haven’t had much discussion about how you approach your work.', 'There may be more to your learning than a teacher has had a chance to observe. A specific question can reveal your reasoning and help you learn, without needing to be the most talkative student.', 'Bring one piece of work to a teacher. Explain one choice you made or one part you found difficult, then ask a specific question. A short written message is fine too.', 'yale', 'Yale values specific teacher observations about thinking, learning, and classroom contributions. Recommendation requirements differ by college.');
  }
  if (established && A.p_progress === 'a2' && ['a0', 'a2'].includes(A.p_feedback) && ['a0', 'a3'].includes(A.p_time)) {
    add('meaning', ['duration', 'progress', 'feedback', 'time'], 'You’ve stayed with an activity for months, but feel you’re doing much the same thing at the same level.', 'Consistency is a strength. If you want to grow in this activity, a different kind of practice or a small responsibility could help more than starting another activity.', 'Pick one skill or task in your existing activity you want to improve. Ask someone experienced for one small stretch goal. Check back in a few weeks. Keeping the activity just for enjoyment is also okay.', 'mit', 'MIT encourages activities that genuinely interest students and recognizes different commitments. Progress here is an optional personal goal, not an admissions checklist.');
  }
  return found.slice(0, 3).map(insight => ({ ...insight, step: A.p_time === 'a0'
    ? 'Fit this into something you already do; no new commitment is needed. ' + insight.step
    : A.p_time === 'a1' ? 'Use an example at home or school; this doesn’t require a paid program or travel. ' + insight.step : insight.step }));
}

export const EXAMPLE_PROFILES = [
  { name: 'Curious student', detail: 'Grade 9 · enjoys a topic, hasn’t tried using it yet', answers: { grade: '9', p_classes: 'a0', p_options: 'a2', p_interest: 'a0', p_apply: 'a2', p_duration: 'a1', p_progress: 'a0', p_feedback: 'a0', p_community: 'a0', p_impact: 'a1', p_teachers: 'a1', p_teacherhelp: 'a0', p_time: 'a3' } },
  { name: 'Busy contributor', detail: 'Grade 8 · helps at home, has a full schedule', answers: { grade: '8', p_classes: 'a1', p_options: 'a3', p_interest: 'a2', p_apply: 'a3', p_duration: 'a2', p_progress: 'a1', p_feedback: 'a3', p_community: 'a1', p_impact: 'a0', p_teachers: 'a3', p_teacherhelp: 'a3', p_time: 'a0' } },
  { name: 'Longtime participant', detail: 'Grade 11 · has stayed involved, wants a next step', answers: { grade: '11', p_classes: 'a1', p_options: 'a0', p_interest: 'a1', p_apply: 'a1', p_duration: 'a2', p_progress: 'a2', p_feedback: 'a2', p_community: 'a0', p_impact: 'a1', p_teachers: 'a0', p_teacherhelp: 'a2', p_time: 'a3' } },
] satisfies { name: string; detail: string; answers: Answers }[];
