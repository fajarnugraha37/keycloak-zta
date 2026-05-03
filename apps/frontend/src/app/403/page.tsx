export default function ForbiddenPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <p className="text-8xl font-bold text-gray-200">403</p>
        <p className="text-xl text-gray-600 mt-2">Access Denied</p>
        <p className="text-sm text-gray-400 mt-1">ZTA Block — You do not have permission</p>
        <a href="/employee/dashboard" className="mt-4 inline-block px-4 py-2 bg-gray-800 text-white rounded-lg">
          Return to Dashboard
        </a>
      </div>
    </div>
  );
}
