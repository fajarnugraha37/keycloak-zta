import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <h1 className="text-4xl font-bold text-gray-900">Corporate Expense Platform</h1>
      <p className="text-lg text-gray-600 mt-2">B2B SaaS — Zero Trust Architecture</p>
      <Link
        href="/auth/login"
        className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
      >
        Sign In to Portal
      </Link>
    </main>
  );
}
