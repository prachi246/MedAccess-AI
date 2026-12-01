// User Profile page: display info, edit name, logout.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/Button';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/hooks/useAuth';
import { fetchAnalyses, updateProfileName } from '@/services/api';
import type { AnalysisRecord } from '@/types';
import { Spinner, UserIcon, LogoutIcon, CheckIcon } from '@/components/Icons';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const { show } = useToast();
  const navigate = useNavigate();

  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editName, setEditName] = useState(false);
  const [nameValue, setNameValue] = useState('');
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const records = await fetchAnalyses();
        if (active) setAnalyses(records);
      } catch {
        // non-critical
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const displayName = user?.displayName || '';
  const email = user?.email || '';

  async function handleSaveName() {
    if (!nameValue.trim()) {
      show('Name cannot be empty.', 'error');
      return;
    }
    setSavingName(true);
    try {
      await updateProfileName(nameValue.trim());
      // Update local Firebase profile too for display persistence.
      if (user) {
        const { updateProfile } = await import('firebase/auth');
        await updateProfile(user, { displayName: nameValue.trim() });
      }
      show('Profile name updated.', 'success');
      setEditName(false);
    } catch (err) {
      show(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setSavingName(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <AppLayout>
      <div className="mb-6 mt-2 lg:mt-0">
        <h1 className="text-2xl font-bold text-navy-700">Profile</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage your account information.
        </p>
      </div>

      <div className="max-w-2xl space-y-6">
        {/* Profile card */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-2xl font-bold">
              {(displayName || email || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-navy-700">
                {displayName || 'User'}
              </h2>
              <p className="text-sm text-gray-500">{email}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between py-3 border-t border-gray-100">
              <div>
                <span className="text-xs text-gray-500 font-medium block mb-0.5">
                  Full Name
                </span>
                {editName ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={nameValue}
                      onChange={(e) => setNameValue(e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-navy-300"
                      placeholder="Your name"
                    />
                    <Button size="sm" onClick={handleSaveName} loading={savingName}>
                      <CheckIcon size={14} /> Save
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditName(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <span className="text-sm text-navy-700 font-medium">
                    {displayName || 'Not set'}
                  </span>
                )}
              </div>
              {!editName && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setNameValue(displayName);
                    setEditName(true);
                  }}
                >
                  Edit
                </Button>
              )}
            </div>

            <div className="flex items-center justify-between py-3 border-t border-gray-100">
              <div>
                <span className="text-xs text-gray-500 font-medium block mb-0.5">
                  Email
                </span>
                <span className="text-sm text-navy-700 font-medium">{email}</span>
              </div>
              <UserIcon size={18} className="text-gray-400" />
            </div>

            <div className="flex items-center justify-between py-3 border-t border-gray-100">
              <div>
                <span className="text-xs text-gray-500 font-medium block mb-0.5">
                  User ID
                </span>
                <span className="text-xs text-gray-500 font-mono break-all">
                  {user?.uid}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between py-3 border-t border-gray-100">
              <div>
                <span className="text-xs text-gray-500 font-medium block mb-0.5">
                  Account Created
                </span>
                <span className="text-sm text-navy-700">
                  {user?.metadata.creationTime
                    ? new Date(user.metadata.creationTime).toLocaleDateString(
                        'en-US',
                        { year: 'numeric', month: 'long', day: 'numeric' }
                      )
                    : 'N/A'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Stats card */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-navy-700 mb-4">
            Account Statistics
          </h3>
          {loading ? (
            <div className="flex items-center gap-2 text-gray-400">
              <Spinner size={18} /> Loading...
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-3 bg-gray-50 rounded-xl">
                <div className="text-2xl font-bold text-navy-700">
                  {analyses.length}
                </div>
                <div className="text-xs text-gray-500 mt-1">Total Analyses</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-xl">
                <div className="text-2xl font-bold text-green-600">
                  {analyses.filter((a) => a.overall_score !== null && a.overall_score >= 80).length}
                </div>
                <div className="text-xs text-gray-500 mt-1">High Score</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-xl">
                <div className="text-2xl font-bold text-amber-600">
                  {analyses.filter((a) => a.overall_score !== null && a.overall_score >= 50 && a.overall_score < 80).length}
                </div>
                <div className="text-xs text-gray-500 mt-1">Moderate</div>
              </div>
            </div>
          )}
        </div>

        {/* Logout */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <Button variant="danger" onClick={handleLogout}>
            <LogoutIcon size={18} /> Logout
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
