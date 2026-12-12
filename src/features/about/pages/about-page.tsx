import { useStack } from '../api';

export function AboutPage() {
  const { data: stack, isPending, isError } = useStack();

  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <h1 className="text-4xl font-bold tracking-tight text-gray-900">
        About This Starter
      </h1>

      <p className="max-w-lg text-lg text-gray-600">
        A modern React starter template powered by Vite, TypeScript, TanStack
        Router, TanStack Query, Tailwind CSS, and Storybook.
      </p>

      {isPending && <p className="text-gray-500">Loading…</p>}
      {isError && <p className="text-red-600">Couldn't load the stack.</p>}
      {stack && (
        <ul className="mt-4 space-y-2 text-left text-gray-600">
          {stack.map((item) => (
            <li key={item.name} className="flex items-center gap-2">
              <span className="text-indigo-600">{item.icon}</span>
              <strong>{item.name}</strong> – {item.description}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
