import type { Answers, Question } from './quiz';

export const STUDENT_RESEARCH = {
  interests: { name: 'Pew · Teen goals', url: 'https://www.pewresearch.org/social-trends/2025/03/13/teens-future-plans-and-goals/', theme: 'Students value enjoyable careers and can be unsure about their next step.' },
  access: { name: 'Afterschool Alliance · Middle school access', url: 'https://afterschoolalliance.org/documents/AA3PM-2025/AA3PM-Middle-School-Youth-Brief-2025.pdf', theme: 'Parent reports identify cost, transportation, and availability as barriers. We ask students about their own circumstances.' },
  support: { name: 'Gallup · Student support', url: 'https://news.gallup.com/poll/713831/engaged-students-confident-post-high-school-future.aspx', theme: 'Among students ages 14–19, relevant learning and adult support are associated with feeling prepared for the future.' },
  exposure: { name: 'Gallup · Options after high school', url: 'https://news.gallup.com/poll/691418/gen-parents-lack-knowledge-post-high-school-options.aspx', theme: 'Students ages 16–18 report limited knowledge of pathways; some find direct experience especially helpful.' },
  pressure: { name: 'Pew · Academic pressure', url: 'https://www.pewresearch.org/social-trends/2025/03/13/pressures-teens-are-facing/', theme: 'Many teens report pressure around grades and activities. Suggestions should fit the student’s workload.' },
} as const;
export type ResearchKey = keyof typeof STUDENT_RESEARCH;
export type PathQuestion = Question & { section: string; source?: ResearchKey };
const grade: PathQuestion = { id: 'grade', title: 'What grade are you in?', section: 'Choose your path', options: [6,7,8,9,10,11,12].map(g => ({ id: String(g), label: `${g}th grade` })) };
const make = (prefix: string, key: string, title: string, section: string, options: [string, string][], source?: ResearchKey, help?: string, text?: Question['text']): PathQuestion => ({ id: `${prefix}_${key}`, title, section, options: options.map(([id, label]) => ({ id, label })), source, help, text });
const focus: [string, string][] = [['tech', 'Coding, games, or technology'], ['creative', 'Art, music, writing, or making things'], ['sport', 'Sports or fitness'], ['science', 'Science, nature, or how things work'], ['people', 'Helping people, work, or responsibilities at home'], ['exploring', 'I’m still looking for an interest']];
const duration: [string,string][] = [['new','I’m just starting or haven’t tried it'], ['months','A few months'], ['year','A year or more'], ['none','This isn’t a regular activity for me']];
const progress: [string,string][] = [['growing','I’m learning new skills or taking on new tasks'], ['repeat','I mostly repeat the same things'], ['stuck','I’m trying, but don’t know how to improve'], ['na','I haven’t started or just do it for fun']];
const feedback: [string,string][] = [['used','I tried advice from someone who knows the activity'], ['unused','I got advice but haven’t tried it'], ['none','I haven’t asked anyone for advice'], ['na','This doesn’t apply right now']];
const load: [string,string][] = [['room','I keep up and have some free time'], ['full','I keep up, but my schedule is full'], ['behind','I often fall behind or feel stuck'], ['varies','It changes from week to week']];
const exposure: [string,string][] = [['handsOn','I’ve tried a related task, class, visit, or work experience'], ['conversation','I’ve spoken with someone who does it'], ['online','I’ve mainly seen it online or heard about it'], ['none','I haven’t explored a job or career yet']];
const support: [string,string][] = [['specific','Yes, someone has helped me choose a next step'], ['general','People encourage me, but we haven’t made a plan'], ['unknown','I’m not sure who I could ask'], ['private','I’d rather figure it out myself for now']];
const barriers: [string,string][] = [['time','Not enough time or too many responsibilities'], ['cost','Cost'], ['travel','Getting there or finding something nearby'], ['where','I don’t know where to find an opportunity'], ['start','I’m not sure what to do first'], ['none','Nothing major right now']];

export const MIDDLE_QUESTIONS: PathQuestion[] = [grade,
  make('m','activity','Which interest would you like to explore or get better at?','Your interests',focus,'interests','It can be something you already enjoy or something you want to try.',{label:'Name the activity or topic',ph:'e.g. basketball, drawing, Minecraft'}),
  make('m','goal','What would you most like help with right now?','What you want',[['try','Finding something new to try'],['improve','Getting better at an interest I already have'],['career','Finding out what jobs connect to my interests'],['school','Making schoolwork easier to manage']],'interests'),
  make('m','do','What do you currently do with that interest?','What you do',[['watch','Watch, read, or play, mostly on my own'],['practice','Practice or make things on my own'],['group','Take part with a club, team, class, or other people'],['responsibility','Use it while helping at home or doing a job'],['notyet','I haven’t tried it yet']],'interests'),
  make('m','duration','How long have you been doing it?','What you do',duration),
  make('m','progress','When you spend time on it, what usually happens?','How it is going',progress),
  make('m','feedback','Has anyone shown you how to improve at it?','How it is going',feedback),
  make('m','school','How are homework and studying fitting into your week?','Your week',load,'pressure',undefined,{label:'A school subject you want help with',ph:'e.g. math, English, science'}),
  make('m','exposure','Have you explored a job connected to something you like?','Exploring the future',exposure,'interests','You don’t need to choose a career. “Not yet” is a useful answer.'),
  make('m','support','Is there an adult you could ask for help with your goal?','People who can help',support,undefined,'A teacher, family member, librarian, coach, or another trusted adult can count.'),
  make('m','next','If you wanted to try something this month, would you know where to start?','Your next step',[['ready','Yes, I know a place or small activity I could try'],['found','I found something, but haven’t worked out how to join'],['unknown','No, I don’t know what is available'],['notlooking','I haven’t looked yet']],'access'),
  make('m','barrier','What would make that next step hardest?','What fits your life',barriers,'access'),
];
export const HIGH_QUESTIONS: PathQuestion[] = [grade,
  make('h','activity','Which interest, activity, or responsibility would you like help building on?','Your starting point',focus,'interests','Include personal projects, paid work, or helping at home.',{label:'Name the activity, subject, or field',ph:'e.g. robotics, piano, nursing'}),
  make('h','goal','What would you most like to make progress on this term?','What you want',[['try','Finding an activity that fits my interests'],['improve','Developing a skill or making progress in an activity'],['career','Testing a possible career direction'],['college','Working out my next steps toward college'],['school','Balancing school with my other commitments']],'interests'),
  make('h','do','How does this interest or responsibility show up in your life now?','What you do',[['watch','I mostly learn about it through videos, reading, or games'],['practice','I practice or work on personal projects'],['group','I take part in an organized activity or class'],['responsibility','I do it through paid work or responsibilities at home'],['notyet','I haven’t done much with it yet']],'interests'),
  make('h','duration','How long have you been regularly involved?','Your experience',duration),
  make('h','progress','What best describes your recent progress in that activity?','Your experience',progress),
  make('h','feedback','What have you done with feedback on that activity?','Your experience',feedback),
  make('h','school','How much room do school and your current commitments leave you?','Your workload',load,'pressure',undefined,{label:'A school subject you want help with',ph:'e.g. chemistry, algebra, history'}),
  make('h','exposure','What have you done to find out what a career you’re considering is actually like?','Career exploration',exposure,'exposure','If you’re undecided, choose the last option.'),
  make('h','support','Has someone helped you turn your goal into a specific next step?','Guidance',support,'support'),
  make('h','next','Where are you with planning for education after high school?','College planning',[['fit','I’ve compared interests, requirements, and costs for some options'],['names','I have some college names, but haven’t checked the details'],['unclear','I’m interested in college, but don’t know the steps yet'],['explore','I’m still deciding which education or work route fits me']],'exposure','You don’t need a final college list or a major to answer.'),
  make('h','barrier','What is the biggest obstacle to the goal you chose?','What fits your life',barriers,'pressure'),
];
export const PATHWAY_QUESTIONS = [...MIDDLE_QUESTIONS, ...HIGH_QUESTIONS.slice(1)];
export const pathwayFor = (A: Answers): 'middle' | 'high' | null => ['6','7','8'].includes(A.grade) ? 'middle' : ['9','10','11','12'].includes(A.grade) ? 'high' : null;
export const questionsFor = (A: Answers): PathQuestion[] => pathwayFor(A) === 'middle' ? MIDDLE_QUESTIONS : pathwayFor(A) === 'high' ? HIGH_QUESTIONS : [grade];
export const isPathwayAnswers = (A: Answers) => Object.keys(A).some(k => /^(m|h)_/.test(k));
export const isPathwayComplete = (A: Answers) => !!pathwayFor(A) && questionsFor(A).every(q => q.options.some(o => o.id === A[q.id]));
export function keepPathwayAnswers(A: Answers): Answers {
  const allowed = new Set(questionsFor(A).flatMap(q => [q.id, ...(q.text ? [q.id + '_text'] : [])]));
  return Object.fromEntries(Object.entries(A).filter(([k]) => allowed.has(k)));
}
export const PATHWAY_AREAS = [
  {k:'access',title:'An opportunity that fits your life'}, {k:'exposure',title:'A closer look at a possible career'},
  {k:'practice',title:'A next step inside your current activity'}, {k:'workload',title:'Room for the goal you chose'},
  {k:'collegeFit',title:'Turn college interest into a plan'}, {k:'firstTry',title:'A small first experience'},
  {k:'guidance',title:'A person who can help with the next step'},
];
export interface PathInsight { id: string; title: string; observation: string; why: string; step: string; source: ResearchKey; sourceContext: string; evidence: {question:string;answer:string}[] }
export function findPathwayInsights(A: Answers): PathInsight[] {
  if (!isPathwayComplete(A)) return [];
  const prefix = pathwayFor(A) === 'middle' ? 'm' : 'h';
  const v = (k:string) => A[`${prefix}_${k}`];
  const questions = questionsFor(A);
  const label = (k:string) => questions.find(q => q.id === `${prefix}_${k}`)?.options.find(o => o.id === v(k))?.label || '';
  const custom = A[`${prefix}_activity_text`]?.trim().slice(0,40);
  const subjects: Record<string,string> = {tech:'technology or games',creative:'a creative activity',sport:'sports or fitness',science:'science or nature',people:'helping people or working',exploring:'a new interest'};
  const topic = custom || subjects[v('activity')] || 'your interest';
  const goal = v('goal'), barrier = v('barrier'), results: PathInsight[] = [];
  const add = (id:string,title:string,observation:string,why:string,step:string,source:ResearchKey,keys:string[]) => results.push({id,title,observation,why,step,source,sourceContext:STUDENT_RESEARCH[source].theme + ' This suggestion is our interpretation of your answers, not a research-validated score.',evidence:keys.map(k=>{const q=questions.find(q=>q.id===`${prefix}_${k}`)!;return {question:q.title,answer:label(k)+(k==='activity'&&custom?` (${custom})`:'')};})});
  if (goal === 'school' || (['full','behind'].includes(v('school')) && barrier === 'time')) {
    const subject = A[`${prefix}_school_text`]?.trim().slice(0,40) || 'one school task';
    add('workload', goal==='school' ? 'Make a manageable plan for '+subject : 'Make room before adding to '+topic,
      goal==='school' ? `You chose help with schoolwork. Your week: ${label('school').toLowerCase()}.` : `You want to ${label('goal').toLowerCase()}, while your week is already stretched.`,
      'The missing piece may be deciding what fits in your week, rather than finding another commitment.',
      v('school')==='room' ? `Choose one task in ${subject} that you want to feel more confident about. Ask a teacher what to practice first and set aside one short review session this week.` : `Look at your next seven days with a trusted adult. Choose ${subject} to work on first, and identify one commitment you can shorten, postpone, or get help with. Protect time for rest.`, 'pressure',['goal','school','barrier']);
  }
  if (goal!=='school' && ['cost','travel','where'].includes(barrier)) {
    const step = barrier==='cost' ? `Ask a teacher or librarian for one free way to explore ${topic}. Check materials or fees before committing.` : barrier==='travel' ? `Look for one way to explore ${topic} at school or from home. If an in-person option matters to you, ask a trusted adult to help check transport before signing up.` : `Ask a teacher, librarian, or counselor to help locate one beginner-friendly option in ${topic}. Write down how to join and any costs.`;
    add('access', `Find an accessible next step in ${topic}`, `You have a goal in ${topic}, but ${label('barrier').toLowerCase()} is getting in the way.`, 'This points to an access or information barrier. It doesn’t establish a lack of motivation or ability.',step,'access',['activity','goal','barrier']);
  }
  if (goal==='career' && ['online','none'].includes(v('exposure'))) {
    add('exposure', `Try a closer look at work connected to ${topic}`, 'You want to explore a career direction, but haven’t yet tried related work or talked with someone who does it.',
      'A small real-world example could help you decide what interests you before choosing a bigger commitment.',
      prefix==='m' ? `With a trusted adult, find a short interview with someone working in ${topic}, or ask a teacher to arrange a conversation. Pick one everyday task from that work to learn about. You don’t need to pick a career.` : `Ask a teacher or counselor to help arrange a short conversation with someone working in ${topic}. Ask what an ordinary day involves and what beginners misunderstand. Try one safe, free beginner task if possible.`,
      prefix==='m'?'interests':'exposure',['activity','goal','exposure']);
  }
  if (goal==='improve' && ['months','year'].includes(v('duration')) && ['repeat','stuck'].includes(v('progress'))) {
    const steps:Record<string,string> = {tech:'Choose one feature, strategy, or small problem you cannot handle yet. Ask someone experienced for feedback on your attempt.',creative:'Pick one small piece or section. Ask for feedback on one technique, then make a second version.',sport:'Ask a coach, PE teacher, or experienced teammate for one specific skill to practice. Keep the practice short and check back after two weeks.',science:'Choose a small question or investigation. Ask a teacher to help you choose a safe way to test one idea.',people:'Choose one existing task you want to handle better. Ask the person you help or work with what one useful improvement would be.',exploring:'Choose one small skill to try twice. Notice what got easier and what you want help with.'};
    add('practice', `Change the next practice step in ${topic}`, 'You want to improve and have stayed involved, but your recent practice feels repetitive or stuck.',
      v('feedback')==='unused'?'You already have advice to test. Trying it may be more useful than adding practice hours.':'You may benefit from a specific challenge or feedback within the activity you already do.',
      v('feedback')==='unused'?'Choose one suggestion you received and try it in your next session. Compare the result with your previous attempt.':steps[v('activity')], 'interests',['activity','goal','duration','progress','feedback']);
  }
  if (prefix==='h' && goal==='college' && ['names','unclear','explore'].includes(v('next'))) {
    add('collegeFit', 'Turn your college interest into a first comparison', `You want college-planning help and are interested in ${topic}, but haven’t compared the details of your options yet.`,
      'Knowing names is different from knowing which options fit your interests, requirements, and practical circumstances.',
      Number(A.grade)<=10?'Choose one possible course or field to explore. With a counselor or trusted adult, compare what two colleges teach in that field, the classes you would need, and the types of financial support they explain. Treat this as exploration.':'With a counselor or trusted adult, compare two possible colleges: relevant programs, admission requirements, application dates, and their published cost and financial-aid information. Write down the next unanswered question for each.', 'exposure',['activity','goal','next']);
  }
  if (goal==='try' && ['watch','notyet'].includes(v('do')) && barrier!=='time' && !['cost','travel','where'].includes(barrier)) {
    add('firstTry', `Make a small first try in ${topic}`, 'You want to try an activity, but most of your contact with it has been watching or reading, or you haven’t started yet.',
      'A small trial can help you decide what you enjoy without committing to a club, paid program, or long project.',
      `Choose one beginner task in ${topic} you can try at home or school for 15 minutes. Ask for help choosing it if needed. Afterwards, decide whether you want to try again, change it, or explore something else.`, 'interests',['activity','goal','do','barrier']);
  }
  if (['general','unknown'].includes(v('support')) && ['start','where'].includes(barrier) && !results.some(r=>r.id==='access')) {
    add('guidance', `Find someone to help with your next step in ${topic}`, 'You have a goal, but encouragement hasn’t yet become a clear action, or you aren’t sure who to ask.',
      'The useful connection may be a person who can help choose one realistic next step.',
      `Ask a teacher, librarian, counselor, coach, or trusted adult: “I want to ${goal==='career'?'explore work connected to':goal==='improve'?'improve at':'get started with'} ${topic}. Can you help me choose one next step that fits my week?”`, 'support',['activity','goal','support','barrier']);
  }
  // The goal gates each finding. Never prescribe growth to a student who only wants enjoyment.
  return results.slice(0,3).map(r=>({...r,step:barrier==='time'&&r.id!=='workload'?'Fit this into an existing activity; no new weekly commitment is needed. '+r.step:barrier==='cost'&&r.id!=='access'?'Use a free option at home or school. '+r.step:barrier==='travel'&&r.id!=='access'?'Start at school or from home with a trusted adult’s help. '+r.step:r.step}));
}
const baseMiddle: Answers = {grade:'7',m_activity:'tech',m_goal:'try',m_do:'watch',m_duration:'new',m_progress:'na',m_feedback:'na',m_school:'room',m_exposure:'none',m_support:'general',m_next:'unknown',m_barrier:'travel',m_activity_text:'game design'};
const baseHigh: Answers = {grade:'11',h_activity:'science',h_goal:'career',h_do:'practice',h_duration:'months',h_progress:'growing',h_feedback:'used',h_school:'room',h_exposure:'online',h_support:'general',h_next:'explore',h_barrier:'start',h_activity_text:'environmental science'};
export const PATHWAY_EXAMPLES = [
  {name:'Middle school · explore',detail:'Grade 7 · wants to try game design, needs an accessible option',answers:baseMiddle},
  {name:'Middle school · improve',detail:'Grade 8 · plays basketball, wants more effective practice',answers:{...baseMiddle,grade:'8',m_activity:'sport',m_goal:'improve',m_do:'group',m_duration:'year',m_progress:'stuck',m_feedback:'none',m_support:'specific',m_next:'ready',m_barrier:'none',m_activity_text:'basketball'}},
  {name:'High school · careers',detail:'Grade 11 · interested in environmental science, wants firsthand exposure',answers:baseHigh},
  {name:'High school · college',detail:'Grade 12 · interested in animation, has college names but no comparison',answers:{...baseHigh,grade:'12',h_activity:'creative',h_goal:'college',h_next:'names',h_support:'specific',h_barrier:'none',h_activity_text:'animation'}},
] satisfies {name:string;detail:string;answers:Answers}[];
