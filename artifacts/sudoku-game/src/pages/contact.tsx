import { Link } from "wouter";
import { ArrowLeft, Mail } from "lucide-react";
import { usePageMeta } from "@/components/page-meta";

export default function Contact() {
  usePageMeta({
    title: "Contact Us | Play Brain Games . Online",
    description:
      "Contact the Play Brain Games . Online team for support, feedback, bug reports, privacy questions, or account deletion help.",
    path: "/contact",
  });

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-4 pt-4 pb-8 sm:px-6">
      <Link href="/" className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-muted">
        <ArrowLeft className="h-4 w-4" /> Home
      </Link>

      <header className="rounded-2xl border border-border bg-card px-5 py-6 sm:px-7">
        <p className="flex items-center gap-2 text-sm font-semibold text-primary">
          <Mail className="h-4 w-4" /> Contact
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">Contact Us</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Have a question, found a bug, or want to share feedback about the games? Email the team
          and include the game name and the device or browser you were using when relevant.
        </p>
      </header>

      <section className="space-y-4 rounded-2xl border border-border bg-card px-5 py-6 text-sm leading-relaxed text-muted-foreground sm:px-7">
        <div>
          <h2 className="text-base font-semibold text-foreground">General questions and feedback</h2>
          <p className="mt-1">
            Email{" "}
            <a className="font-medium text-foreground underline underline-offset-2" href="mailto:help@playbraingames.online">
              help@playbraingames.online
            </a>{" "}
            for gameplay questions, bug reports, feedback, or suggestions. We read every message and
            usually reply within a few business days.
          </p>
        </div>
        <div>
          <h2 className="text-base font-semibold text-foreground">Privacy and account requests</h2>
          <p className="mt-1">
            Email{" "}
            <a className="font-medium text-foreground underline underline-offset-2" href="mailto:support@playbraingames.online">
              support@playbraingames.online
            </a>{" "}
            for privacy questions or help with account deletion. You can also read the{" "}
            <Link href="/privacy" className="font-medium text-foreground underline underline-offset-2">
              Privacy Policy
            </Link>{" "}
            and the{" "}
            <Link href="/account-deletion" className="font-medium text-foreground underline underline-offset-2">
              account deletion page
            </Link>
            .
          </p>
        </div>
        <div>
          <h2 className="text-base font-semibold text-foreground">Business and content enquiries</h2>
          <p className="mt-1">
            Email{" "}
            <a className="font-medium text-foreground underline underline-offset-2" href="mailto:info@playbraingames.online">
              info@playbraingames.online
            </a>{" "}
            for partnerships, press, or content corrections.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card px-5 py-5 text-sm">
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <Link href="/about" className="font-semibold text-primary underline-offset-2 hover:underline">About the site</Link>
          <Link href="/guides" className="font-semibold text-primary underline-offset-2 hover:underline">Game guides</Link>
          <Link href="/articles" className="font-semibold text-primary underline-offset-2 hover:underline">Strategy articles</Link>
          <Link href="/privacy" className="font-semibold text-primary underline-offset-2 hover:underline">Privacy Policy</Link>
          <Link href="/terms" className="font-semibold text-primary underline-offset-2 hover:underline">Terms</Link>
        </div>
      </section>
    </div>
  );
}
