import NewEventForm from "./NewEventForm";

export const metadata = { title: "Create event" };

export default function NewEventPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-10">
      <h1 className="font-display text-3xl font-bold tracking-tight">Create your event</h1>
      <p className="mt-1 text-sm text-stone">
        Two minutes now, a lifetime of memories later.
      </p>
      <div className="mt-8 rounded-3xl border border-ink/5 bg-white p-7 shadow-sm">
        <NewEventForm />
      </div>
    </main>
  );
}
