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
  return <main className="public-site noggin-v2" id="top">
    <header className="n2-nav">
      <a className="n2-brand" href="#top" aria-label="Noggin home"><span><Brain size={22}/></span><strong>noggin</strong></a>
      <nav aria-label="Main navigation"><a href="#how">How it works</a><a href="#explore">Explore</a><a href="#noggimigo">Noggimigo</a><a href="#principles">Our principles</a></nav>
      <div className="n2-nav-actions"><button className="n2-quiet" onClick={onEnter}>Open demo</button><button className="n2-button" onClick={onExplore}>Explore lessons <ArrowRight size={16}/></button></div>
    </header>

    <section className="n2-hero">
      <div className="n2-hero-copy">
        <div className="n2-eyebrow"><span/> A LEARNING SPACE WITH ROOM TO THINK</div>
        <h1>Make room<br/>for <em>your kind</em><br/>of curious.</h1>
        <p className="n2-lede">Clear explanations. Thoughtful practice. Support you can shape. Noggin gives learners more than one way to move through an idea.</p>
        <div className="n2-hero-actions"><button className="n2-button n2-button-large" onClick={onExplore}>Find something to learn <ArrowRight size={17}/></button><button className="n2-play-link" onClick={onEnter}><span><Play size={13} fill="currentColor"/></span> Take a look around</button></div>
        <div className="n2-trust-line"><ShieldCheck size={16}/> No streak pressure. No fixed learner labels. Your pace, your progress.</div>
      </div>
      <div className="n2-hero-scene" aria-label="A preview of a Noggin lesson about fractions">
        <div className="n2-scene-scribble">curiosity<br/>looks good<br/>on you <span>✳</span></div>
        <div className="n2-scene-index">FIELD NOTE <b>001</b></div>
        <div className="n2-lesson-window">
          <div className="n2-window-top"><span className="n2-window-mark"><Brain size={15}/></span><b>Today, let's explore</b><span className="n2-window-dots">•••</span></div>
          <div className="n2-lesson-meta"><span>MATHEMATICS</span><i/> <span>FOUNDATIONS</span></div>
          <h2>Fractions are numbers, not just slices.</h2>
          <p>A fraction describes a quantity made from equal parts of a whole.</p>
          <div className="n2-fraction-demo"><div className="n2-fraction-pie"><i/><i/><i/><i/></div><div><strong>3/4</strong><small>three equal parts<br/>out of four</small></div><span className="n2-fraction-note">A whole, shared fairly.</span></div>
          <div className="n2-window-bottom"><span><CheckCircle2 size={14}/> Worked example</span><span>Practice next <ArrowRight size={13}/></span></div>
        </div>
        <div className="n2-sticky-note"><span>✦</span><b>It's okay to pause.</b><small>Learning isn't a race.</small></div>
        <div className="n2-scene-orbit n2-orbit-a"/><div className="n2-scene-orbit n2-orbit-b"/>
      </div>
      <div className="n2-hero-bottom"><span>THOUGHTFUL BY DESIGN</span><span>01 — UNDERSTAND</span><span>02 — EXPLORE</span><span>03 — TRY IT YOURSELF</span></div>
    </section>

    <section className="n2-manifesto" id="how">
      <div className="n2-section-tag">01 / THE NOGGIN WAY</div>
      <div className="n2-manifesto-main"><h2>Learning isn't one-size-fits-all.<br/><em>It shouldn't feel that way, either.</em></h2><p>Some days you need a worked example. Sometimes a hint is enough. Sometimes you just need a little more time with the idea. Noggin is built to make those choices feel normal.</p></div>
      <div className="n2-method-grid">
        <article><span className="n2-method-no">A</span><div className="n2-method-icon"><BookOpen size={21}/></div><h3>Get the idea</h3><p>Start with a clear objective and an explanation focused on the concept—not unnecessary noise.</p></article>
        <article className="n2-method-featured"><span className="n2-method-no">B</span><div className="n2-method-icon"><Lightbulb size={21}/></div><h3>See the thinking</h3><p>Worked examples make the steps visible, so the reasoning matters as much as the answer.</p><span className="n2-featured-stamp">TAKE YOUR TIME ✳</span></article>
        <article><span className="n2-method-no">C</span><div className="n2-method-icon"><CheckCircle2 size={21}/></div><h3>Try it yourself</h3><p>Practice gives you feedback and an explanation you can return to whenever you need.</p></article>
      </div>
    </section>

    <section className="n2-explore" id="explore">
      <div className="n2-explore-head"><div><div className="n2-section-tag">02 / THE STARTER COLLECTION</div><h2>Pick a thread.<br/><em>See where it goes.</em></h2></div><p>A growing collection of lessons across different subjects. Start with a question that catches your attention.</p></div>
      <div className="n2-subject-grid">
        <article className="n2-subject n2-subject-math"><div className="n2-subject-top"><span>01 / MATHEMATICS</span><b>∑</b></div><h3>Patterns, numbers<br/>&amp; possibilities.</h3><p>Explore fractions, equivalence and the logic behind equations.</p><small>2 courses · 3 lessons</small></article>
        <article className="n2-subject n2-subject-science"><div className="n2-subject-top"><span>02 / SCIENCE</span><b>✳</b></div><h3>Little systems.<br/>Big questions.</h3><p>Follow energy through plants and trace a complete circuit.</p><small>2 courses · 2 lessons</small></article>
        <article className="n2-subject n2-subject-language"><div className="n2-subject-top"><span>03 / LANGUAGE</span><b>Aa</b></div><h3>Sounds become<br/>something.</h3><p>Explore how speech sounds connect to letters and spelling.</p><small>1 course · 1 lesson</small></article>
        <article className="n2-subject n2-subject-life"><div className="n2-subject-top"><span>04 / LIFE SKILLS</span><b>◎</b></div><h3>Understand what<br/>you're feeling.</h3><p>Build language for emotions and practise thoughtful reflection.</p><small>1 course · 1 lesson</small></article>
      </div>
      <div className="n2-collection-foot"><span>THE CURRENT COLLECTION · 6 COURSES · 7 LESSONS</span><button className="n2-inline-link" onClick={onExplore}>Browse all lessons <ArrowRight size={15}/></button></div>
    </section>

    <section className="n2-choice">
      <div className="n2-choice-art"><div className="n2-choice-card"><div className="n2-choice-card-head"><span>YOUR SPACE, YOUR SETTINGS</span><span>•••</span></div><div className="n2-setting-line"><span>Lesson pace</span><b>Balanced</b></div><div className="n2-setting-track"><i/></div><div className="n2-setting-line"><span>Visual explanations</span><b className="n2-on">On <Check size={12}/></b></div><div className="n2-setting-switch"><i/></div><div className="n2-choice-card-foot"><span>↳</span> Change these whenever you like.</div></div><span className="n2-choice-doodle">a little<br/>more you <b>✳</b></span></div>
      <div className="n2-choice-copy"><div className="n2-section-tag">03 / MAKE IT YOURS</div><h2>Support that<br/><em>leaves you in charge.</em></h2><p>Choose a lesson pace, switch visual explanations on or off, and decide what kind of optional support you want. These are preferences—not labels, diagnoses, or assumptions about ability.</p><button className="n2-inline-link" onClick={onEnter}>Explore the learning demo <ArrowRight size={15}/></button></div>
    </section>

    <section className="n2-noggimigo" id="noggimigo">
      <div className="n2-nog-art"><div className="n2-nog-halo"/><div className="n2-nog-body"><span/><span/></div><i className="n2-nog-star">✦</i><i className="n2-nog-spark">✳</i></div>
      <div className="n2-nog-copy"><div className="n2-section-tag">04 / A COMPANION, NOT A REQUIREMENT</div><h2>Meet Noggimigo.</h2><p className="n2-nog-lede">A little help, when you want it.</p><p>Noggimigo is Noggin's optional AI tutoring companion in supported lessons. Ask a question or request another explanation while you work through an idea.</p><small>AI-generated responses can be mistaken. You can always return to the lesson's own explanations and worked examples.</small></div>
    </section>

    <section className="n2-principles" id="principles">
      <div className="n2-principles-head"><div className="n2-section-tag">05 / WHAT WE BELIEVE</div><h2>Curiosity deserves<br/><em>careful technology.</em></h2><p>We want learning tools to be useful, respectful and honest about what they can—and cannot—know.</p></div>
      <div className="n2-principle-list"><article><span>01</span><div><h3>Choice stays with the learner.</h3><p>Support prompts and presentation preferences are optional. Learners remain in control.</p></div><b>↗</b></article><article><span>02</span><div><h3>Evidence before assumptions.</h3><p>We work from observable interactions, not fixed learning-style labels or guesses about ability.</p></div><b>↗</b></article><article><span>03</span><div><h3>Technology has boundaries.</h3><p>AI can assist, but it can also be wrong. We make room for checking, questioning and human judgement.</p></div><b>↗</b></article></div>
    </section>

    <section className="n2-faq" id="faq"><div><div className="n2-section-tag">06 / GOOD TO KNOW</div><h2>Questions are<br/><em>part of learning.</em></h2></div><div className="n2-faq-list"><details><summary>Is Noggin designed for one kind of learner?</summary><p>No. Noggin aims to offer clear structure and adjustable presentation preferences without assuming every learner needs the same thing.</p></details><details><summary>Is the curriculum complete?</summary><p>Not yet. The current starter collection contains six courses and seven lessons, and is still being developed.</p></details><details><summary>Do I have to use Noggimigo?</summary><p>No. Noggimigo is optional and appears in supported lessons. You can use the lesson explanations and practice without opening the tutor.</p></details><details><summary>Does Noggin have accounts and cloud sync?</summary><p>The current learning demo stores progress and preferences in this browser. Accounts and cross-device progress are not available yet.</p></details></div></section>

    <section className="n2-final"><div><div className="n2-section-tag">A GOOD PLACE TO BEGIN</div><h2>Follow your curiosity.</h2><p>Start with one idea. See what you make of it.</p></div><button className="n2-button n2-button-large" onClick={onExplore}>Explore Noggin <ArrowRight size={17}/></button><span className="n2-final-star">✳</span></section>
    <footer className="n2-footer"><div className="n2-footer-brand"><a className="n2-brand" href="#top"><span><Brain size={21}/></span><strong>noggin</strong></a><p>Learning with room for different minds.</p></div><nav aria-label="Footer navigation"><a href="#how">How it works</a><a href="#explore">Explore</a><a href="#noggimigo">Noggimigo</a><a href="#principles">Our principles</a><a href="#faq">FAQ</a></nav><small>Early learning demo · Progress and preferences are stored in this browser</small></footer>
  </main>;
}
function Dashboard({ completed, accuracy, attemptCount, attempts, hasStarted, resumeLesson, onResume, onOpenLesson, onCourse, onExplore }: {
  completed: string[]; accuracy: number; attemptCount: number; attempts: Attempt[]; hasStarted: boolean; resumeLesson: Lesson; onResume: () => void; onOpenLesson: (lesson: Lesson) => void; onCourse: (course: Course) => void; onExplore: () => void;
}) {
  const recentAttempts = [...attempts].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 3);
  return <div className="dashboard-page noggin-dashboard">
    <section className="dashboard-intro"><div><span>YOUR LEARNING SPACE</span><h1>{hasStarted ? "Welcome back." : "Welcome to Noggin."}</h1><p>{hasStarted ? "Your next step is ready whenever you are." : "Explore a subject, start with one lesson, and find your own rhythm."}</p></div></section>
    <section className="noggimigo-welcome">
      <svg className="noggimigo-avatar" viewBox="0 0 84 84" role="img" aria-label="Noggimigo, a curious blue creature with expressive eyes"><path className="noggimigo-ink" d="M15 57 C10 48 13 31 23 23 C30 17 37 16 43 18 C46 9 54 5 61 9 C65 12 63 19 60 23 C71 29 75 41 72 54 C70 68 59 76 43 76 C28 76 19 69 15 57Z"/><path className="noggimigo-crest" d="M43 19 C45 10 53 5 60 9 C65 13 61 20 57 25 C52 22 47 21 43 19Z"/><path className="noggimigo-eye" d="M29 43 C30 39 34 38 36 42 C37 46 35 50 32 50 C29 49 28 46 29 43Z"/><path className="noggimigo-eye" d="M49 42 C50 38 54 38 56 41 C58 45 56 49 53 49 C50 49 48 46 49 42Z"/><path className="noggimigo-cheek" d="M19 53 Q16 56 18 60"/><path className="noggimigo-cheek" d="M67 52 Q70 55 68 59"/></svg>
      <div className="noggimigo-bubble"><div><strong>Noggimigo</strong><span className="companion-label">YOUR STUDY COMPANION</span><button aria-label="Dismiss welcome" onClick={(event)=>event.currentTarget.closest(".noggimigo-bubble")?.classList.add("dismissed")}><X size={14}/></button></div><p>Hi! Ready to explore something new? I can offer hints and another way to think about a lesson.</p></div>
    </section>
    <section className="noggin-stat-grid" aria-label="Learning summary">
      <article className="noggin-stat gems"><span className="stat-icon"><CheckCircle2 size={19}/></span><strong>{completed.length}</strong><small>Lessons completed</small></article>
      <article className="noggin-stat lessons"><span className="stat-icon"><Activity size={19}/></span><strong>{attemptCount ? `${accuracy}%` : "—"}</strong><small>Answer accuracy</small></article>
      <article className="noggin-stat streak"><span className="stat-icon"><BookOpen size={19}/></span><strong>{attemptCount}</strong><small>Practice answers</small></article>
    </section>
    <section className="today-focus">
      <div className="focus-heading"><span className="focus-icon"><Sparkles size={19}/></span><div><h2>{hasStarted ? "Pick up where you left off" : "Start with one small step"}</h2><p>{hasStarted ? "Your last lesson is ready when you are." : "Choose a first lesson. You can move at your own pace."}</p></div></div>
      <button className="focus-lesson" onClick={onResume}><span><small>{hasStarted ? "PICK UP WHERE YOU LEFT OFF" : "A GOOD PLACE TO START"}</small><strong>{resumeLesson.title}</strong><em>{resumeLesson.subject} · {resumeLesson.level}</em></span><span className="focus-action"><Play size={17} fill="currentColor"/></span></button>
    </section>
    {recentAttempts.length > 0 && <section className="recent-practice"><div className="noggin-section-heading"><div><span>YOUR LEARNING ACTIVITY</span><h2>Recent practice</h2></div><span className="recent-practice-count">{attemptCount} {attemptCount === 1 ? "answer" : "answers"} so far</span></div><div className="recent-practice-list">{recentAttempts.map((attempt, index) => { const lesson = lessons.find((item) => item.id === attempt.lessonId); if (!lesson) return null; const date = new Date(attempt.at); const dateLabel = Number.isNaN(date.getTime()) ? "Saved attempt" : date.toLocaleDateString(undefined, { month: "short", day: "numeric" }); return <button className="recent-practice-item" key={`${attempt.lessonId}-${attempt.at}-${index}`} onClick={() => onOpenLesson(lesson)}><span className="recent-practice-icon"><BookOpen size={17}/></span><span className="recent-practice-copy"><strong>{lesson.title}</strong><small>{lesson.subject} · {dateLabel}</small></span><span className={attempt.correct ? "recent-practice-result is-correct" : "recent-practice-result"}>{attempt.correct ? "Correct" : "Attempted"}</span><ArrowRight className="recent-practice-arrow" size={16}/></button>; })}</div></section>}
    <section className="noggin-course-section"><div className="noggin-section-heading"><div><span>KEEP EXPLORING</span><h2>Choose what to learn next</h2></div><button onClick={onExplore}>See all subjects <ArrowRight size={16}/></button></div><div className="course-grid">{courses.map((course,index)=><CourseCard key={course.id} course={course} completed={completed} onClick={()=>onCourse(course)} index={index}/>)}</div></section>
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
        {supportSuggestion && <aside className="feedback-box support-suggestion" role="status" aria-live="polite"><div className="feedback-title"><Lightbulb size={19}/>{supportSuggestion.title}</div><p>{supportSuggestion.message}</p>{supportSuggestion.kind === "step-by-step" && <ol className="support-steps">{lesson.workedExample.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>}</aside>}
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
        <NoggimigoPanel lessonId={lesson.id as "fractions"|"equivalent-fractions"|"algebra-balance"|"photosynthesis"|"circuits"|"phonics"|"emotion-compass"}/>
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
