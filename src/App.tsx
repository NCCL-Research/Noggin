import { useEffect, useState, type ReactNode } from "react";
import {
  Activity, ArrowLeft, ArrowRight, Bookmark, BookOpen, Brain, Check, CheckCircle2,
  GraduationCap, Home, Lightbulb, Play, Search, Settings2,
  ShieldCheck, Sparkles, Star, X
} from "lucide-react";
import { calculateAccuracy, type Attempt } from "./lib/progress";
import { readStoredValue, writeStoredValue } from "./lib/browserStorage";
import { courses, lessons, type Course, type Lesson } from "./features/curriculum/model";
import { NoggimigoPanel } from "./features/noggimigo/NoggimigoPanel";
import { getLearningSupportSuggestion, isLearningSupportFormat, type LearningSupportFormat } from "./learning/adaptation/model";

type View = "dashboard" | "curriculum" | "course" | "saved" | "profile" | "qa";





const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

const isAttemptArray = (value: unknown): value is Attempt[] =>
  Array.isArray(value) && value.every((item) =>
    typeof item === "object" && item !== null &&
    typeof (item as Attempt).lessonId === "string" &&
    typeof (item as Attempt).correct === "boolean" &&
    typeof (item as Attempt).at === "string"
  );

const isString = (value: unknown): value is string => typeof value === "string";
const isBoolean = (value: unknown): value is boolean => typeof value === "boolean";

const readStore = <T,>(key: string, fallback: T, isValid: (value: unknown) => value is T): T =>
  readStoredValue(key, fallback, isValid);

const writeStore = (key: string, value: unknown) => {
  // Storage failures must not interrupt the learner's current session.
  writeStoredValue(key, value);
};

export default function App() {
  const [view, setView] = useState<View>("dashboard");
  const [hasEntered, setHasEntered] = useState(false);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [completed, setCompleted] = useState<string[]>(() => readStore("noggin.completed", [], isStringArray));
  const [attempts, setAttempts] = useState<Attempt[]>(() => readStore("noggin.attempts", [], isAttemptArray));
  const [saved, setSaved] = useState<string[]>(() => readStore("noggin.saved", [], isStringArray));
  const [lastLessonId, setLastLessonId] = useState<string>(() => readStore("noggin.lastLesson", "fractions", isString));
  const [hasOpenedLesson, setHasOpenedLesson] = useState<boolean>(() => readStore("noggin.hasOpenedLesson", false, isBoolean));
  const [selected, setSelected] = useState("");
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null);
  const [supportEnabled, setSupportEnabled] = useState<boolean>(() => readStore("noggin.support.enabled", true, isBoolean));
  const [supportFormat, setSupportFormat] = useState<LearningSupportFormat>(() => readStore("noggin.support.format", "worked-example", isLearningSupportFormat));
  const [pacing, setPacing] = useState<string>(() => readStore("noggin.pacing", "Balanced", isString));
  const [visuals, setVisuals] = useState<boolean>(() => readStore("noggin.visuals", true, isBoolean));

  useEffect(() => writeStore("noggin.completed", completed), [completed]);
  useEffect(() => writeStore("noggin.attempts", attempts), [attempts]);
  useEffect(() => writeStore("noggin.saved", saved), [saved]);
  useEffect(() => writeStore("noggin.lastLesson", lastLessonId), [lastLessonId]);
  useEffect(() => writeStore("noggin.hasOpenedLesson", hasOpenedLesson), [hasOpenedLesson]);
  useEffect(() => writeStore("noggin.support.enabled", supportEnabled), [supportEnabled]);
  useEffect(() => writeStore("noggin.support.format", supportFormat), [supportFormat]);
  useEffect(() => writeStore("noggin.pacing", pacing), [pacing]);
  useEffect(() => writeStore("noggin.visuals", visuals), [visuals]);

  const accuracy = calculateAccuracy(attempts);
  const resumeLesson = lessons.find((lesson) => lesson.id === lastLessonId) ?? lessons[0];
  const savedLessons = lessons.filter((lesson) => saved.includes(lesson.id));

  const openCourse = (course: Course) => {
    setSelectedCourseId(course.id);
    setActiveLesson(null);
    setView("course");
  };

  const openLesson = (lesson: Lesson) => {
    setActiveLesson(lesson);
    setSelectedCourseId(lesson.courseId);
    setLastLessonId(lesson.id);
    setHasOpenedLesson(true);
    setSelected("");
    setFeedback(null);
    setView("dashboard");
  };

  const submitAnswer = () => {
    if (!activeLesson || !selected) return;
    const correct = selected === activeLesson.answer;
    setAttempts((current) => [...current, { lessonId: activeLesson.id, correct, at: new Date().toISOString() }]);
    setFeedback(correct ? "correct" : "incorrect");
    if (correct) setCompleted((current) => current.includes(activeLesson.id) ? current : [...current, activeLesson.id]);
  };

  const toggleSaved = (id: string) => setSaved((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const activeCourse = activeLesson ? courses.find((course) => course.id === activeLesson.courseId) : undefined;

  if (!hasEntered) return <PublicLanding onEnter={() => setHasEntered(true)} onExplore={() => { setHasEntered(true); setView("curriculum"); }} />;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header className="learner-topnav">
        <button className="learner-brand" onClick={() => { setView("dashboard"); setActiveLesson(null); }} aria-label="Noggin home">
          <span className="learner-brand-mark"><Brain size={21}/></span><strong>Noggin</strong>
        </button>
        <nav className="learner-links" aria-label="Learning navigation">
          {[
            {label:"Home",view:"dashboard" as View,icon:Home},
            {label:"Learn",view:"curriculum" as View,icon:GraduationCap},
            {label:"Progress",view:"qa" as View,icon:Activity},
            {label:"Library",view:"saved" as View,icon:Bookmark},
            {label:"Settings",view:"profile" as View,icon:Settings2}
          ].map((item) => { const Icon=item.icon; return <button key={item.label} aria-current={view===item.view&&!activeLesson?"page":undefined} className={view===item.view&&!activeLesson?"active":""} onClick={()=>{setView(item.view);setActiveLesson(null);}}><Icon size={15}/><span>{item.label}</span></button>; })}
        </nav>
        <div className="learner-status">
          <span className="status-chip">Learning space</span>
          <button className="learner-icon-button" aria-label="Learning preferences" onClick={()=>{setView("profile");setActiveLesson(null);}}><Settings2 size={17}/></button>
          <button className="learner-avatar" aria-label="Profile" onClick={()=>{setView("profile");setActiveLesson(null);}}>N</button>
        </div>
      </header>
      <main className="main-area" id="main-content" tabIndex={-1}>

        <div className="page-wrap">
          {activeLesson ? (
            <LessonRoom lesson={activeLesson} course={activeCourse} attempts={attempts} selected={selected} setSelected={setSelected} feedback={feedback} submitAnswer={submitAnswer} retryAnswer={() => { setSelected(""); setFeedback(null); }} supportEnabled={supportEnabled} supportFormat={supportFormat} visuals={visuals} pacing={pacing} saved={saved.includes(activeLesson.id)} toggleSaved={() => toggleSaved(activeLesson.id)} completed={completed.includes(activeLesson.id)} hasNext={lessons.filter((item) => item.courseId === activeLesson.courseId).findIndex((item) => item.id === activeLesson.id) < lessons.filter((item) => item.courseId === activeLesson.courseId).length - 1} onBack={() => { setActiveLesson(null); setView("course"); }} onNext={() => { const courseLessons = lessons.filter((item) => item.courseId === activeLesson.courseId); const index = courseLessons.findIndex((item) => item.id === activeLesson.id); if (index >= 0 && index < courseLessons.length - 1) openLesson(courseLessons[index + 1]); else { setActiveLesson(null); setView("course"); } }} />
          ) : view === "dashboard" ? (
            <Dashboard completed={completed} accuracy={accuracy} attemptCount={attempts.length} attempts={attempts} hasStarted={hasOpenedLesson || attempts.length > 0 || completed.length > 0} resumeLesson={resumeLesson} onResume={() => openLesson(resumeLesson)} onOpenLesson={openLesson} onCourse={openCourse} onExplore={() => setView("curriculum")} />
          ) : view === "curriculum" ? (
            <Curriculum completed={completed} onCourse={openCourse} />
          ) : view === "course" ? (
            <CourseOverview course={courses.find((course) => course.id === selectedCourseId) ?? courses[0]} completed={completed} onBack={() => setView("curriculum")} onOpenLesson={openLesson} />
          ) : view === "saved" ? (
            <SavedLibrary savedLessons={savedLessons} onOpen={openLesson} onRemove={toggleSaved}/>
          ) : view === "profile" ? (
            <Profile supportEnabled={supportEnabled} setSupportEnabled={setSupportEnabled} supportFormat={supportFormat} setSupportFormat={setSupportFormat} pacing={pacing} setPacing={setPacing} visuals={visuals} setVisuals={setVisuals}/>
          ) : (
            <QaPage attempts={attempts} completed={completed} saved={saved} />
          )}
        </div>
      </main>
    </div>
  );
}


function PublicLanding({ onEnter, onExplore }: { onEnter: () => void; onExplore: () => void }) {
  return <main className="public-site figma-public noggin-home" id="top">
    <header className="figma-public-nav">
      <a className="figma-brand" href="#top" aria-label="Noggin home"><span><Brain size={21}/></span><strong>Noggin</strong></a>
      <nav aria-label="Public navigation"><a href="#approach">Approach</a><a href="#learning-paths">Explore</a><a href="#noggimigo">Noggimigo</a><a href="#principles">Our principles</a></nav>
      <div className="figma-nav-actions"><button className="login-link" onClick={onEnter}>Open demo</button><button className="get-started" onClick={onExplore}>Explore lessons <ArrowRight size={16}/></button></div>
    </header>

    <section className="noggin-hero">
      <div className="noggin-hero-copy">
        <span className="noggin-kicker"><span/> A LEARNING SPACE FOR CURIOUS MINDS</span>
        <h1>Curiosity<br/><em>looks good</em><br/>on you.</h1>
        <p>Follow the questions that catch your attention. Build understanding, try ideas out, and learn in a way that leaves room to think.</p>
        <div className="noggin-hero-actions"><button className="get-started" onClick={onExplore}>Find something to explore <ArrowRight size={16}/></button><a href="#approach">Get to know Noggin <span>↓</span></a></div>
        <div className="noggin-hero-note"><ShieldCheck size={15}/> No streak pressure. No fixed learner labels. Just room to learn.</div>
      </div>
      <div className="noggin-hero-art" aria-label="A visual preview of learning with Noggin">
        <div className="hero-scene-grid" aria-hidden="true"/>
        <div className="hero-sun-disc" aria-hidden="true"/>
        <div className="hero-orbit hero-orbit-one"/><div className="hero-orbit hero-orbit-two"/>
        <div className="hero-idea-tag"><span>✳</span><div><b>Stay curious</b><small>One question can lead anywhere.</small></div></div>
        <div className="hero-learning-card">
          <div className="hero-learning-top"><span className="hero-learning-mark"><Brain size={17}/></span><span>THE LEARNING SPACE</span><i>01 / EXPLORE</i></div>
          <div className="hero-learning-visual"><div className="hero-fraction-orb"><span>3</span><i/><span>4</span></div><div className="hero-learning-label"><small>MATHEMATICS</small><b>What makes a fraction?</b><p>Start with the idea. Then see it in action.</p></div></div>
          <div className="hero-learning-bottom"><span><CheckCircle2 size={14}/> Understand</span><span>Try a question <ArrowRight size={14}/></span></div>
        </div>
        <div className="hero-side-note"><span>?</span><b>What if<br/>you tried…</b></div>
        <div className="hero-spark hero-spark-one">✳</div><div className="hero-spark hero-spark-two">✦</div>
      </div>
    </section>

    <section className="noggin-proof-strip" aria-label="What Noggin brings together">
      <span>One learning space</span><i/><span>Clear explanations</span><i/><span>Practice with feedback</span><i/><span>Flexible preferences</span>
    </section>

    <section className="noggin-approach" id="approach">
      <div className="noggin-section-intro"><span className="noggin-kicker">THE NOGGIN APPROACH</span><h2>Structure when you need it.<br/><em>Flexibility when you don't.</em></h2><p>Learning can feel more manageable when the next step is clear, the explanation makes sense, and there's room to pause or try again.</p></div>
      <div className="noggin-approach-grid">
        <article className="approach-card approach-blue"><span className="approach-number">01</span><div className="approach-icon"><BookOpen size={22}/></div><h3>Understand the idea</h3><p>Lessons begin with a clear objective and a focused explanation of the concept.</p></article>
        <article className="approach-card approach-mint"><span className="approach-number">02</span><div className="approach-icon"><Lightbulb size={22}/></div><h3>See it worked through</h3><p>Step-by-step examples make the reasoning visible, not just the final answer.</p></article>
        <article className="approach-card approach-cream"><span className="approach-number">03</span><div className="approach-icon"><CheckCircle2 size={22}/></div><h3>Try it for yourself</h3><p>Practice questions give feedback and an explanation you can revisit.</p></article>
      </div>
    </section>

    <section className="noggin-paths" id="learning-paths">
      <div className="noggin-paths-heading"><div><span className="noggin-kicker">START SOMEWHERE INTERESTING</span><h2>Follow a question.<br/><em>Find your next idea.</em></h2></div><p>Explore the starter collection of lessons currently available in Noggin. More learning paths can be added as the curriculum grows.</p></div>
      <div className="noggin-path-grid">
        <article className="noggin-path-card path-math"><span>01 / MATHEMATICS</span><b>∑</b><h3>Patterns &amp; problem-solving</h3><p>Fractions, equivalence and the logic behind equations.</p><small>2 courses · 3 lessons</small></article>
        <article className="noggin-path-card path-science"><span>02 / SCIENCE</span><b>⚛</b><h3>Explore how things work</h3><p>Follow energy through plants and trace a complete circuit.</p><small>2 courses · 2 lessons</small></article>
        <article className="noggin-path-card path-language"><span>03 / LANGUAGE</span><b>Aa</b><h3>Sounds, words &amp; meaning</h3><p>Explore how speech sounds connect to letters and spelling.</p><small>1 course · 1 lesson</small></article>
        <article className="noggin-path-card path-life"><span>04 / LIFE SKILLS</span><b>◎</b><h3>Emotions &amp; reflection</h3><p>Build language for feelings and practise thoughtful reflection.</p><small>1 course · 1 lesson</small></article>
      </div>
      <div className="noggin-paths-foot"><span>Starter curriculum · 6 courses · 7 lessons</span><button className="noggin-text-link" onClick={onExplore}>Browse the learning space <ArrowRight size={15}/></button></div>
    </section>

    <section className="noggin-flexibility">
      <div className="flexibility-visual"><div className="flexibility-sheet"><span>YOUR LEARNING PREFERENCES</span><div><b>Lesson pacing</b><strong>Balanced</strong></div><div className="flexibility-rule"><i/></div><div><b>Visual explanations</b><strong className="enabled-label">On <Check size={13}/></strong></div><div className="flexibility-toggle"><i/></div><small>Preferences can be changed whenever you like.</small></div><div className="flexibility-spark">✳</div></div>
      <div className="flexibility-copy"><span className="noggin-kicker">A SPACE YOU CAN ADJUST</span><h2>Different ways in.<br/><em>Same respect for every learner.</em></h2><p>Choose a comfortable lesson pace and switch visual explanations on or off. These are simple presentation preferences—not labels, diagnoses, or assumptions about what a learner can do.</p><button className="noggin-text-link" onClick={onEnter}>Open the learning demo <ArrowRight size={15}/></button></div>
    </section>

    <section className="noggin-companion" id="noggimigo">
      <div className="companion-mark" aria-hidden="true"><div className="companion-orbit"/><svg className="noggimigo-character" viewBox="0 0 160 170"><path className="character-shadow" d="M30 143 Q80 158 130 143"/><path className="character-body" d="M34 117 C22 99 24 66 42 45 C53 32 68 27 82 31 C91 10 115 8 128 23 C139 36 130 51 122 59 C140 77 140 111 122 131 C104 151 57 151 34 117Z"/><path className="character-crest" d="M82 32 C89 12 112 8 126 23 C137 35 128 49 119 58 C108 45 96 37 82 32Z"/><ellipse className="character-eye" cx="62" cy="84" rx="5" ry="7"/><ellipse className="character-eye" cx="101" cy="84" rx="5" ry="7"/><path className="character-cheek" d="M43 101 Q51 106 58 101 M107 101 Q115 106 123 101"/></svg><span className="companion-star">✦</span></div>
      <div className="companion-copy"><span className="noggin-kicker">MEET NOGGIMIGO</span><h2>A curious companion for the tricky bits.</h2><p>Stuck on a step? Want a hint instead of the answer? Noggimigo can guide practice, offer another explanation, and help you think through a question in supported lessons.</p><small>Always optional. Generated explanations can make mistakes, so Noggin keeps lesson content and verified checks available alongside the tutor.</small></div>
    </section>

    <section className="noggin-principles" id="principles">
      <div className="principles-heading">
        <span className="noggin-kicker">BUILT AROUND PEOPLE, NOT PROFILES</span>
        <h2>Support should be useful.<br/><em>And honest about its limits.</em></h2>
        <p>Noggin is being developed with learner agency, accessibility and responsible technology at its centre.</p>
      </div>
      <div className="principles-grid">
        <article><span className="principle-icon"><ShieldCheck size={20}/></span><h3>Choice stays with the learner</h3><p>Support prompts and presentation preferences are optional. Learners can change their settings and continue without them.</p></article>
        <article><span className="principle-icon"><BookOpen size={20}/></span><h3>Evidence before assumptions</h3><p>We work from observable learning interactions—not diagnoses, fixed learning-style labels or guesses about ability.</p></article>
        <article><span className="principle-icon"><Lightbulb size={20}/></span><h3>Technology with boundaries</h3><p>Noggimigo can help explain and guide, but generated wording can be wrong. Lesson content and deterministic checks remain important.</p></article>
      </div>
    </section>

    <section className="noggin-faq" id="faq">
      <div><span className="noggin-kicker">A FEW THINGS YOU MAY BE WONDERING</span><h2>Good questions<br/><em>belong here.</em></h2></div>
      <div className="noggin-faq-list">
        <details><summary>Is Noggin designed for one kind of learner?</summary><p>No. Noggin aims to offer clear structure and adjustable presentation preferences without assuming every learner needs the same thing.</p></details>
        <details><summary>Does Noggin currently have a full curriculum?</summary><p>Not yet. The current experience is an early starter collection with six courses and seven lessons. The curriculum is still being developed.</p></details>
        <details><summary>Do I need to use Noggimigo?</summary><p>No. Noggimigo is optional and appears in supported lessons. You can use the lesson explanations and practice without opening the tutor.</p></details>
        <details><summary>Is this a finished account-based platform?</summary><p>The current learning demo stores progress and preferences in this browser. Accounts and cross-device progress are not available yet.</p></details>
      </div>
    </section>

    <section className="noggin-final-cta"><div><span className="noggin-kicker">YOUR NEXT STEP CAN BE A SMALL ONE</span><h2>Curiosity is a good place to begin.</h2><p>Open the learning space and explore the lessons currently available.</p></div><button className="get-started" onClick={onExplore}>Explore Noggin <ArrowRight size={16}/></button></section>
    <footer className="noggin-footer"><div className="noggin-footer-brand"><a className="figma-brand" href="#top"><span><Brain size={21}/></span><strong>Noggin</strong></a><p>Learning that makes room for different minds.</p></div><div className="noggin-footer-links"><a href="#approach">Our approach</a><a href="#learning-paths">Learning paths</a><a href="#noggimigo">Noggimigo</a><a href="#principles">Our principles</a><a href="#faq">Questions</a></div><small>Early learning demo · Progress and preferences are stored in this browser</small></footer>
  </main>;
}
function Dashboard({ completed, accuracy, attemptCount, attempts, hasStarted, resumeLesson, onResume, onOpenLesson, onCourse, onExplore }: {
  completed: string[]; accuracy: number; attemptCount: number; attempts: Attempt[]; hasStarted: boolean; resumeLesson: Lesson; onResume: () => void; onOpenLesson: (lesson: Lesson) => void; onCourse: (course: Course) => void; onExplore: () => void;
}) {
  const recentAttempts = [...attempts].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 3);
  const totalLessons = lessons.length;
  const completionPercent = totalLessons ? Math.round((completed.length / totalLessons) * 100) : 0;

  return <div className="dashboard-page noggin-dashboard dashboard-v2">
    <section className="dashboard-v2-hero">
      <div className="dashboard-v2-copy">
        <span className="dashboard-v2-eyebrow">YOUR LEARNING SPACE</span>
        <h1>{hasStarted ? <>Welcome back.<br/><em>What's next?</em></> : <>Curiosity looks<br/><em>good on you.</em></>}</h1>
        <p>{hasStarted ? "Your learning space is ready. Pick up a thread or follow a new question." : "A place to explore ideas, practise at your own pace, and find your own way forward."}</p>
        <div className="dashboard-v2-actions">
          <button className="dashboard-v2-primary" onClick={onResume}>{hasStarted ? "Continue learning" : "Start exploring"} <ArrowRight size={16}/></button>
          <button className="dashboard-v2-secondary" onClick={onExplore}>Browse all lessons</button>
        </div>
      </div>
      <aside className="dashboard-v2-companion">
        <div className="dashboard-v2-mascot-wrap">
          <svg className="dashboard-v2-mascot" viewBox="0 0 84 84" role="img" aria-label="Noggimigo, a curious blue creature"><path className="noggimigo-ink" d="M15 57 C10 48 13 31 23 23 C30 17 37 16 43 18 C46 9 54 5 61 9 C65 12 63 19 60 23 C71 29 75 41 72 54 C70 68 59 76 43 76 C28 76 19 69 15 57Z"/><path className="noggimigo-crest" d="M43 19 C45 10 53 5 60 9 C65 13 61 20 57 25 C52 22 47 21 43 19Z"/><path className="noggimigo-eye" d="M29 43 C30 39 34 38 36 42 C37 46 35 50 32 50 C29 49 28 46 29 43Z"/><path className="noggimigo-eye" d="M49 42 C50 38 54 38 56 41 C58 45 56 49 53 49 C50 49 48 46 49 42Z"/></svg>
        </div>
        <div className="dashboard-v2-companion-copy">
          <span>MEET YOUR STUDY COMPANION</span>
          <strong>Noggimigo</strong>
          <p>Hints, guided practice, and another way into an idea — when the lesson supports it.</p>
        </div>
        <span className="dashboard-v2-sparkle" aria-hidden="true">✳</span>
      </aside>
    </section>

    <section className="dashboard-v2-overview" aria-label="Learning overview">
      <article className="dashboard-v2-progress-card">
        <div className="dashboard-v2-card-heading"><span>YOUR PROGRESS</span><span>{completionPercent}%</span></div>
        <div className="dashboard-v2-progress-track"><i style={{width: completionPercent + "%"}}/></div>
        <strong>{completed.length} of {totalLessons} lessons completed</strong>
        <small>Every completed lesson adds to your learning trail.</small>
      </article>
      <article className="dashboard-v2-stat">
        <span className="dashboard-v2-stat-icon"><Activity size={18}/></span>
        <strong>{attemptCount ? accuracy + "%" : "—"}</strong>
        <small>Answer accuracy</small>
      </article>
      <article className="dashboard-v2-stat">
        <span className="dashboard-v2-stat-icon"><BookOpen size={18}/></span>
        <strong>{attemptCount}</strong>
        <small>Practice answers</small>
      </article>
    </section>

    <section className="dashboard-v2-continue">
      <div className="dashboard-v2-section-heading">
        <div><span>YOUR NEXT STEP</span><h2>{hasStarted ? "Pick up where you left off" : "Start with one small step"}</h2></div>
        <span className="dashboard-v2-note">No rush. Your pace is yours.</span>
      </div>
      <button className="dashboard-v2-resume" onClick={onResume}>
        <span className="dashboard-v2-resume-mark"><BookOpen size={22}/></span>
        <span className="dashboard-v2-resume-copy"><small>{hasStarted ? "CONTINUE YOUR LEARNING" : "A GOOD PLACE TO BEGIN"}</small><strong>{resumeLesson.title}</strong><em>{resumeLesson.subject} · {resumeLesson.level}</em></span>
        <span className="dashboard-v2-resume-action"><ArrowRight size={18}/></span>
      </button>
    </section>

    {recentAttempts.length > 0 && <section className="recent-practice dashboard-v2-recent"><div className="dashboard-v2-section-heading"><div><span>YOUR LEARNING ACTIVITY</span><h2>Recent practice</h2></div><span className="dashboard-v2-note">{attemptCount} {attemptCount === 1 ? "answer" : "answers"} so far</span></div><div className="recent-practice-list">{recentAttempts.map((attempt, index) => { const lesson = lessons.find((item) => item.id === attempt.lessonId); if (!lesson) return null; const date = new Date(attempt.at); const dateLabel = Number.isNaN(date.getTime()) ? "Saved attempt" : date.toLocaleDateString(undefined, { month: "short", day: "numeric" }); return <button className="recent-practice-item" key={`${attempt.lessonId}-${attempt.at}-${index}`} onClick={() => onOpenLesson(lesson)}><span className="recent-practice-icon"><BookOpen size={17}/></span><span className="recent-practice-copy"><strong>{lesson.title}</strong><small>{lesson.subject} · {dateLabel}</small></span><span className={attempt.correct ? "recent-practice-result is-correct" : "recent-practice-result"}>{attempt.correct ? "Correct" : "Attempted"}</span><ArrowRight className="recent-practice-arrow" size={16}/></button>; })}</div></section>}

    <section className="dashboard-v2-courses"><div className="dashboard-v2-section-heading"><div><span>FOLLOW YOUR CURIOSITY</span><h2>Choose what to learn next</h2></div><button onClick={onExplore}>Explore all <ArrowRight size={15}/></button></div><div className="course-grid">{courses.map((course,index)=><CourseCard key={course.id} course={course} completed={completed} onClick={()=>onCourse(course)} index={index}/>)}</div></section>
  </div>;
}

function Metric({ icon, label, value, note, tone }: { icon: ReactNode; label: string; value: string; note: string; tone: string }) {
  return <div className={`metric metric-${tone}`}><div className="metric-top"><span className="metric-icon">{icon}</span><span className="metric-label">{label}</span></div><strong className="metric-value">{value}</strong><span className="metric-note">{note}</span></div>;
}

function CourseCard({ course, completed, onClick, index }: { course: Course; completed: string[]; onClick: () => void; index: number }) {
  const Icon = course.icon;
  const done = course.lessonIds.filter((id) => completed.includes(id)).length;
  const percent = Math.round(done / course.lessonIds.length * 100);
  return <button className={`course-card field-course course-${course.theme}`} onClick={onClick}>
    <div className="field-course-top"><span>STUDY {String(index+1).padStart(2,"0")}</span><Icon size={21} strokeWidth={1.7}/><span>{course.subject.toUpperCase()}</span></div>
    <div className="field-course-symbol">{course.subject==="Mathematics"?"∑":course.subject==="Science"?"⌁":course.subject==="English"?"Aa":"✳"}</div>
    <div className="course-content"><div className="course-meta"><span>{course.level}</span><i/> <span>{course.lessonIds.length} {course.lessonIds.length===1?"lesson":"lessons"}</span></div><h3>{course.title}</h3><p>{course.description}</p>
      <div className="course-progress"><div className="progress-track"><span style={{width:`${percent}%`}}/></div><span>{done}/{course.lessonIds.length}</span></div>
      <div className="course-action"><span>{percent>0?"Return to this subject":"Open this subject"}</span><ArrowRight size={16}/></div>
    </div>
  </button>;
}

function ArrowUpRightIcon() { return <ArrowRight size={16}/>; }

function Curriculum({ completed, onCourse }: { completed: string[]; onCourse: (course: Course) => void }) {
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("All subjects");
  const subjects = ["All subjects", ...Array.from(new Set(courses.map((course) => course.subject)))];
  const filteredCourses = courses.filter((course) => {
    const matchesSubject = subject === "All subjects" || course.subject === subject;
    const searchText = `${course.title} ${course.subject} ${course.description}`.toLowerCase();
    return matchesSubject && searchText.includes(query.trim().toLowerCase());
  });
  return <div className="subpage"><div className="subpage-heading"><p className="kicker">THE MAP IS YOURS</p><h1>Explore the <span>curriculum.</span></h1><p>Choose a trail that sparks your curiosity. You can move between subjects whenever you like.</p></div><div className="curriculum-tools"><label className="curriculum-search"><Search size={18}/><input aria-label="Search courses" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search subjects, topics, or courses"/></label><label className="curriculum-filter"><span>Subject</span><select aria-label="Filter courses by subject" value={subject} onChange={(event) => setSubject(event.target.value)}>{subjects.map((item) => <option key={item}>{item}</option>)}</select></label><span className="course-result-count">{filteredCourses.length} {filteredCourses.length === 1 ? "course" : "courses"}</span></div>{filteredCourses.length ? <div className="course-grid curriculum-grid">{filteredCourses.map((course, index) => <CourseCard key={course.id} course={course} completed={completed} onClick={() => onCourse(course)} index={index}/>)}</div> : <div className="empty-state curriculum-empty"><div className="empty-icon"><Search size={24}/></div><h2>No courses found</h2><p>Try another search or choose a different subject.</p><button className="text-button" onClick={() => { setQuery(""); setSubject("All subjects"); }}>Clear filters <ArrowRight size={15}/></button></div>}</div>;
}


function CourseOverview({ course, completed, onBack, onOpenLesson }: { course: Course; completed: string[]; onBack: () => void; onOpenLesson: (lesson: Lesson) => void }) {
  const Icon = course.icon;
  const courseLessons = course.lessonIds.map((id) => lessons.find((lesson) => lesson.id === id)).filter((lesson): lesson is Lesson => Boolean(lesson));
  const done = courseLessons.filter((lesson) => completed.includes(lesson.id)).length;
  const percent = courseLessons.length ? Math.round((done / courseLessons.length) * 100) : 0;

  return <div className="subpage course-overview">
    <button className="back-link" onClick={onBack}><ArrowLeft size={16}/> Back to curriculum</button>
    <section className={`course-overview-hero course-${course.theme}`}>
      <div className="course-overview-art"><Icon size={42} strokeWidth={1.5}/></div>
      <div className="course-overview-copy">
        <div className="course-meta"><span>{course.subject}</span><i/> <span>{course.level}</span></div>
        <h1>{course.title}</h1>
        <p>{course.description}</p>
        <div className="course-overview-progress"><div className="progress-track"><span style={{width: String(percent) + "%"}}/></div><span>{done} of {courseLessons.length} lessons completed · {percent}%</span></div>
      </div>
    </section>
    <section className="course-learning-outcomes">
      <div><span className="section-overline">YOUR LEARNING PATH</span><h2>Lessons in this course</h2><p>Work through the lessons in order, or revisit any topic whenever you need.</p></div>
      <div className="course-lesson-list">
        {courseLessons.map((lesson, index) => {
          const isDone = completed.includes(lesson.id);
          return <article className="course-lesson-row" key={lesson.id}>
            <span className={`course-lesson-number ${isDone ? "is-done" : ""}`}>{isDone ? <Check size={17}/> : String(index + 1).padStart(2, "0")}</span>
            <div className="course-lesson-copy"><strong>{lesson.title}</strong><p>{lesson.intro}</p><small>{lesson.level} · Practice question included</small></div>
            <button className="text-button" onClick={() => onOpenLesson(lesson)}>{isDone ? "Review" : "Start lesson"} <ArrowRight size={15}/></button>
          </article>;
        })}
      </div>
    </section>
  </div>;
}

function LessonRoom({ lesson, course, attempts, selected, setSelected, feedback, submitAnswer, retryAnswer, supportEnabled, supportFormat, visuals, pacing, saved, toggleSaved, completed, hasNext, onBack, onNext }: {
  lesson: Lesson; course?: Course; attempts: Attempt[]; selected: string; setSelected: (value: string) => void; feedback: "correct" | "incorrect" | null; submitAnswer: () => void; retryAnswer: () => void; supportEnabled: boolean; supportFormat: LearningSupportFormat; visuals: boolean; pacing: string; saved: boolean; toggleSaved: () => void; completed: boolean; hasNext: boolean; onBack: () => void; onNext: () => void;
}) {
  const supportSuggestion = supportEnabled ? getLearningSupportSuggestion(attempts, lesson.id, supportFormat) : null;
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportDismissed, setSupportDismissed] = useState(false);

  useEffect(() => {
    setSupportOpen(false);
    setSupportDismissed(false);
  }, [lesson.id, attempts.length, supportSuggestion?.kind]);

  return <div className="lesson-room lesson-studio">
    <div className="lesson-studio-top"><button className="back-link" onClick={onBack}><ArrowLeft size={16}/> Course map</button><div className="lesson-studio-count">FIELD NOTE <b>{String(lessons.findIndex((item) => item.id === lesson.id) + 1).padStart(2,"0")}</b><span> / {String(lessons.length).padStart(2,"0")}</span></div></div>
    <div className="lesson-studio-heading"><div className="lesson-studio-subject"><span>{lesson.subject}</span><i/>{lesson.level}<i/> {course?.title ?? "Independent lesson"}</div><h1>{lesson.title}</h1><p>{lesson.intro}</p><div className="lesson-objective"><span>THE POINT OF THIS LESSON</span><strong>{lesson.objective}</strong></div></div>
    <div className="lesson-studio-grid">
      <main className="lesson-studio-main">
        <section className="lesson-workbench">
          <div className="workbench-heading"><span>01 / WORK THROUGH THE IDEA</span><span>READ · TRACE · CONNECT</span></div>
          {visuals ? <div className={`lesson-visual studio-visual visual-${course?.theme ?? "blue"}`}>{lesson.id.includes("fraction") ? <FractionVisual/> : lesson.id === "algebra-balance" ? <BalanceVisual/> : <div className="visual-concept"><span>CONCEPT STUDY</span><strong>{lesson.subject}</strong><small>{lesson.title}</small></div>}</div> : null}
          <div className="worked-example"><div className="worked-example-label"><span>WORKED EXAMPLE</span><h2>{lesson.workedExample.label}</h2></div><ol>{lesson.workedExample.steps.map((step,index)=><li key={index}><span>{String(index+1).padStart(2,"0")}</span><p>{step}</p></li>)}</ol><div className="worked-takeaway"><b>KEEP IN MIND</b><p>{lesson.workedExample.takeaway}</p></div></div>
          <div className="common-mistake"><span>WATCH FOR THIS</span><p>{lesson.commonMistake}</p></div>
        </section>
        {supportSuggestion && !supportDismissed && <aside className="feedback-box support-suggestion" aria-live="polite">
          <div className="feedback-title"><Lightbulb size={19}/>{supportSuggestion.title}</div>
          <p>{supportSuggestion.message}</p>
          <p className="support-rationale">Why this suggestion? {supportSuggestion.rationale}</p>
          {!supportOpen ? <div className="support-actions">
            <button className="primary-button support-reveal" onClick={() => setSupportOpen(true)}>Show me the support <ArrowRight size={15}/></button>
            <button className="text-button" onClick={() => setSupportDismissed(true)}>I'll keep going</button>
          </div> : <div className="support-content">
            {supportSuggestion.kind === "worked-example" ? <>
              <span className="support-content-kicker">WORKED EXAMPLE · {lesson.workedExample.label}</span>
              <ol className="support-steps">{lesson.workedExample.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
              <p className="support-takeaway">{lesson.workedExample.takeaway}</p>
            </> : supportSuggestion.kind === "hint" ? <>
              <span className="support-content-kicker">A CLUE TO THINK WITH</span>
              <p>{lesson.support.hint}</p>
            </> : <>
              <span className="support-content-kicker">LET'S TAKE IT ONE STEP AT A TIME</span>
              <ol className="support-steps">{lesson.support.guidedSteps.map((step, index) => <li key={index}>{step}</li>)}</ol>
            </>}
            <button className="text-button support-close" onClick={() => setSupportOpen(false)}>Hide support</button>
          </div>}
        </aside>}
        <section className="question-block studio-question">
          <div className="question-label"><span>02 / CHECK YOUR THINKING</span><span>ONE QUESTION</span></div>
          <h2>{lesson.question}</h2>
          <div className="answer-options">{lesson.options.map((option,index)=><button key={option} className={`answer-option ${selected===option?"selected":""} ${feedback&&option===lesson.answer?"answer-correct":""}`} aria-pressed={selected===option} onClick={()=>setSelected(option)} disabled={!!feedback}><span className="option-letter">{String.fromCharCode(65+index)}</span><span>{option}</span>{feedback&&option===lesson.answer?<CheckCircle2 size={18}/>:null}</button>)}</div>
          {!feedback ? <button className="primary-button check-button" disabled={!selected} onClick={submitAnswer}>Check my reasoning <ArrowRight size={16}/></button> : <div className={`feedback-box ${feedback}`} role="status" aria-live="polite"><div className="feedback-title">{feedback==="correct"?<><CheckCircle2 size={19}/> Correct — your reasoning holds.</>:<><Lightbulb size={19}/> Not quite. Revisit the idea.</>}</div><p>{lesson.explanation}</p>{feedback==="incorrect"?<button className="text-button" onClick={retryAnswer}>Try another answer <ArrowRight size={15}/></button>:<button className="text-button" onClick={onNext}>{hasNext?"Continue to the next lesson":"Return to course map"} <ArrowRight size={15}/></button>}</div>}
        </section>
        <section className="reflection-card"><span>03 / MAKE IT YOURS</span><h2>One more thought.</h2><p>{lesson.reflection}</p><small>You can think it through before moving on. This reflection is not graded.</small></section>
      </main>
      <aside className="lesson-studio-rail">
        <button className={`save-lesson studio-save ${saved?"is-saved":""}`} onClick={toggleSaved}><Bookmark size={16} fill={saved?"currentColor":"none"}/>{saved?"Saved in your fieldbook":"Save to fieldbook"}</button>
        <div className="lesson-rail-card"><span>YOUR PROGRESS</span><div className="rail-progress"><i className={completed?"done":""}/></div><strong>{completed?"Concept checked":"In the making"}</strong><p>{completed?"You answered the practice question correctly.":"Work through the example, then test your understanding."}</p></div>
        <NoggimigoPanel lessonId={lesson.id}/>
        <div className="lesson-rail-note"><span>LEARNING NOTE</span><p>Understanding grows when you can explain an idea in your own words. Take your time.</p></div>
      </aside>
    </div>
  </div>;
}

function FractionVisual() {
  return <div className="fraction-visual"><div className="pizza"><i/><i/><i/><i/></div><div className="fraction-copy"><span>ONE OUT OF FOUR</span><strong>¼</strong><small>1 slice · 4 equal parts</small></div></div>;
}
function BalanceVisual() {
  return <div className="balance-visual"><div className="balance-beam"/><div className="balance-pan left-pan"><b>x</b><i>+ 3</i></div><div className="balance-pan right-pan"><b>8</b></div><div className="balance-base"/></div>;
}

function SavedLibrary({ savedLessons, onOpen, onRemove }: { savedLessons: Lesson[]; onOpen: (lesson: Lesson) => void; onRemove: (id: string) => void }) {
  return <div className="subpage"><div className="subpage-heading"><p className="kicker">YOUR PERSONAL COLLECTION</p><h1>Your <span>learning library.</span></h1><p>Keep the ideas you want to revisit close at hand.</p></div>{savedLessons.length ? <div className="saved-list">{savedLessons.map((lesson) => <div className="saved-row" key={lesson.id}><div className="saved-icon"><Bookmark size={18}/></div><div><strong>{lesson.title}</strong><small>{lesson.subject} · {lesson.level}</small></div><button className="text-button" onClick={() => onOpen(lesson)}>Open <ArrowRight size={15}/></button><button className="icon-button" aria-label="Remove saved lesson" onClick={() => onRemove(lesson.id)}><X size={17}/></button></div>)}</div> : <div className="empty-state"><div className="empty-icon"><Bookmark size={25}/></div><h2>Your library is waiting.</h2><p>Save a lesson while exploring and it will appear here for easy revision.</p></div>}</div>;
}

function Profile({ supportEnabled, setSupportEnabled, supportFormat, setSupportFormat, pacing, setPacing, visuals, setVisuals }: { supportEnabled: boolean; setSupportEnabled: (v: boolean) => void; supportFormat: LearningSupportFormat; setSupportFormat: (v: LearningSupportFormat) => void; pacing: string; setPacing: (v: string) => void; visuals: boolean; setVisuals: (v: boolean) => void }) {
  return <div className="subpage"><div className="subpage-heading"><p className="kicker">MAKE THIS SPACE YOURS</p><h1>Your learning <span>settings.</span></h1><p>Choose whether Noggin offers optional support after repeated incorrect answers, and what that support looks like. These choices do not label or classify you.</p></div><div className="settings-panel"><div className="setting-row"><div><strong>Optional learning support</strong><p>Allow Noggin to offer a support prompt when the same lesson has two recent incorrect answers.</p></div><button className={`toggle ${supportEnabled ? "on" : ""}`} onClick={() => setSupportEnabled(!supportEnabled)} aria-pressed={supportEnabled} aria-label="Toggle optional learning support"><i/></button></div>{supportEnabled && <div className="setting-row"><div><strong>What kind of support?</strong><p>Choose the prompt that is most useful to you. You can change it at any time.</p></div><select value={supportFormat} onChange={(e) => setSupportFormat(e.target.value as LearningSupportFormat)}><option value="worked-example">Revisit the worked example</option><option value="hint">Get a hint</option><option value="step-by-step">See the steps</option></select></div>}<div className="setting-row"><div><strong>Lesson pacing</strong><p>Choose the rhythm that feels comfortable.</p></div><select value={pacing} onChange={(e) => setPacing(e.target.value)}><option>Gentle</option><option>Balanced</option><option>Focused</option></select></div><div className="setting-row"><div><strong>Visual explanations</strong><p>Show diagrams and visual concept models when available.</p></div><button className={`toggle ${visuals ? "on" : ""}`} onClick={() => setVisuals(!visuals)} aria-pressed={visuals}><i/></button></div><p className="settings-footnote"><ShieldCheck size={15}/> Preferences are stored in this browser for this prototype.</p></div></div>;
}

function QaPage({ attempts, completed, saved }: { attempts: Attempt[]; completed: string[]; saved: string[] }) {
  return <div className="subpage"><div className="subpage-heading"><p className="kicker">ENGINEERING TRANSPARENCY</p><h1>Quality, not <span>guesswork.</span></h1><p>This page reports the current browser profile's learning data. It does not claim automated tests have passed.</p></div><div className="qa-grid"><div className="qa-card"><span>RECORDED ANSWER ATTEMPTS</span><strong>{attempts.length}</strong><small>Stored in this browser</small></div><div className="qa-card"><span>COMPLETED LESSONS</span><strong>{completed.length}</strong><small>Unique lesson completions</small></div><div className="qa-card"><span>SAVED LESSONS</span><strong>{saved.length}</strong><small>Personal library entries</small></div></div><div className="qa-note"><ShieldCheck size={20}/><div><strong>Automated test status: not yet run</strong><p>Run <code>npm test</code> and <code>npm run build</code> in the project environment before treating this build as verified.</p></div></div></div>;
}
