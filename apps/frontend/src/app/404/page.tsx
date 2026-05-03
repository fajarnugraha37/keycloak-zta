export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <p className="text-8xl font-bold text-gray-200">404</p>
        <p className="text-xl text-gray-600 mt-2">Page Not Found</p>
        <a href="/employee/dashboard" className="mt-4 inline-block px-4 py-2 bg-gray-800 text-white rounded-lg">
          Return to Dashboard
        </a>
      </div>
    </div>
  );
}
