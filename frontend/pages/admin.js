import { useEffect, useState } from 'react';
import {
  Users,
  MessageCircle,
  Clock,
  Star,
  Database,
  RefreshCw,
} from 'lucide-react';
import ProtectedRoute from '../components/ProtectedRoute';
import Navbar from '../components/Navbar';
import { fetchAdminAnalytics } from '../services/adminService';
import { formatShortDate, getCategoryLabel } from '../utils/formatters';
import { TUTOR_CATEGORIES } from '../utils/constants';

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminAnalytics();
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const summary = data?.summary || {};
  const cache = data?.cache || {};
  const maxCategoryCount = Math.max(
    1,
    ...(data?.categoryBreakdown || []).map((c) => c.count)
  );

  const statCards = [
    {
      label: 'Total Learners',
      value: summary.totalUsers ?? 0,
      sub: `${summary.activeUsers7d ?? 0} active last 7d`,
      icon: Users,
    },
    {
      label: 'Total Messages',
      value: summary.totalMessages ?? 0,
      sub: `${summary.totalConversations ?? 0} study sessions`,
      icon: MessageCircle,
    },
    {
      label: 'Avg AI Latency',
      value: `${summary.avgResponseTimeMs ?? 0}ms`,
      sub: `Cache hit rate: ${cache.hitRate ?? 0}%`,
      icon: Clock,
    },
    {
      label: 'Avg Tutor Rating',
      value: summary.ratedCount ? `${summary.avgRating}/5` : 'No ratings',
      sub: `${summary.helpfulRate ?? 0}% helpful (${summary.ratedCount ?? 0} rated)`,
      icon: Star,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Admin Panel & AI Analytics
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Monitor learner engagement, tutoring modes, cache efficiency, and AI quality ratings.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAnalytics}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span className="text-xs font-medium">{card.label}</span>
                  <Icon className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">
                  {card.value}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{card.sub}</div>
              </div>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Usage by Tutoring Mode
            </h2>
            {(data?.categoryBreakdown || []).length === 0 ? (
              <p className="text-xs text-slate-500">No tutoring prompts recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {data.categoryBreakdown.map((item) => {
                  const pct = Math.round((item.count / maxCategoryCount) * 100);
                  return (
                    <div key={item.category} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {getCategoryLabel(item.category, TUTOR_CATEGORIES)}
                        </span>
                        <span className="text-slate-500">{item.count} prompts</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Response Cache & 7-Day Activity
              </h2>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Database className="w-3.5 h-3.5" />
                {cache.size ?? 0} cached entries
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <div className="text-lg font-bold text-slate-900 dark:text-white">
                  {cache.hits ?? 0}
                </div>
                <div className="text-[11px] text-slate-500">Cache Hits</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <div className="text-lg font-bold text-slate-900 dark:text-white">
                  {cache.misses ?? 0}
                </div>
                <div className="text-[11px] text-slate-500">Cache Misses</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {cache.hitRate ?? 0}%
                </div>
                <div className="text-[11px] text-slate-500">Hit Rate</div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Daily Prompt Volume
              </h3>
              {(data?.dailyActivity || []).length === 0 ? (
                <p className="text-xs text-slate-500">No activity recorded in the last 7 days.</p>
              ) : (
                <div className="space-y-1.5">
                  {data.dailyActivity.map((day) => (
                    <div key={day.date} className="flex justify-between text-xs py-1 border-b border-slate-100 dark:border-slate-800 last:border-0">
                      <span className="text-slate-600 dark:text-slate-300">{day.date}</span>
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                        {day.messages} messages
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 overflow-x-auto">
          <h2 className="font-semibold text-slate-900 dark:text-white">Recent Learners</h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Level</th>
                <th className="py-2">Last Active</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recentUsers || []).map((u) => (
                <tr key={u._id} className="border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                  <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">{u.name}</td>
                  <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">{u.email}</td>
                  <td className="py-2.5 pr-4">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 font-medium">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 capitalize text-slate-600 dark:text-slate-300">
                    {u.preferences?.difficultyLevel || 'intermediate'}
                  </td>
                  <td className="py-2.5 text-slate-500">{formatShortDate(u.lastActiveAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

export default function AdminPage() {
  return (
    <ProtectedRoute adminOnly>
      <AdminDashboard />
    </ProtectedRoute>
  );
}
