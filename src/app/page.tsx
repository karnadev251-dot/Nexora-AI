import Link from "next/link";
import { Navbar } from "@/components/landing/navbar";
import { TutorPreview } from "@/components/landing/tutor-preview";

const steps = [
  ["Pick a topic", "Choose your subject and exam."],
  ["Learn it your way", "Ask for simple or advanced explanations."],
  ["Practise", "Take quizzes and see where you slip."],
  ["Revise on time", "Return to weak topics before you forget."],
];
const features = [
  ["AI tutor", "Step-by-step help in English, Hindi or Hinglish."],
  ["Learning DNA", "Progress and weak areas based on your own activity."],
  ["Knowledge Universe", "See which topics build on which."],
  ["Exam Arena", "Timed practice for NDA, CDS, SSC and more."],
  ["Study Library", "Ask questions about your own PDFs."],
  ["Revision", "Flashcards and spaced repetition."],
];
const faq = [
  ["Can I use it today?", "You can create an account once the site is connected to its database. Then you can use the tutor, tests, library and revision tools."],
  ["Which languages will the tutor use?", "English, Hindi and Hinglish."],
  ["Are practice questions official past papers?", "Only questions from a verified source will be labelled as past papers."],
  ["Will my documents be private?", "That is the design: only you will be able to open your uploads."],
];

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <section className="nx-sidebar px-4 pb-16 pt-10">
          <div className="mx-auto grid max-w-5xl items-center gap-8 md:grid-cols-2">
            <div>
              <h1 className="text-4xl font-bold leading-tight md:text-5xl">Learn Beyond Limits. Understand Everything.</h1>
              <p className="mt-4 text-[var(--nx-sage)]">A learning companion that explains concepts, finds your weak spots and helps you remember.</p>
              <Link href="/signup" className="mt-6 inline-block rounded-[var(--nx-radius-md)] bg-[var(--nx-gold)] px-5 py-3 font-semibold text-[var(--nx-forest)]">Sign up</Link>
            </div>
            <TutorPreview />
          </div>
        </section>

        <section id="how" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-12">
          <h2 className="text-2xl font-bold">How it works</h2>
          <ol className="mt-4 grid list-decimal gap-4 pl-5 md:grid-cols-4">
            {steps.map(([t, d]) => <li key={t}><h3 className="font-semibold">{t}</h3><p>{d}</p></li>)}
          </ol>
        </section>

        <section id="features" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-6">
          <h2 className="text-2xl font-bold">Features</h2>
          <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
            {features.map(([t, d]) => (
              <div key={t} className="border-t border-[var(--nx-sage)] py-4">
                <h3 className="font-semibold text-[var(--nx-forest)]">{t}</h3><p>{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-12">
          <h2 className="text-2xl font-bold">Questions</h2>
          {faq.map(([q, a]) => (
            <details key={q} className="nx-card mt-3 p-4">
              <summary className="cursor-pointer font-semibold">{q}</summary>
              <p className="mt-2">{a}</p>
            </details>
          ))}
        </section>
      </main>
      <footer className="nx-sidebar px-4 py-8 text-center">
        <p className="font-bold">NEXORA AI</p>
        <p className="text-[var(--nx-sage)]">Learn Beyond Limits. Understand Everything.</p>
      </footer>
    </>
  );
}
