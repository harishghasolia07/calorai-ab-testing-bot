import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  ResponsiveContainer,
} from 'recharts';

const API_BASE_URL = 'http://localhost:3001';

interface MealActivity {
  day: string;
  meal_count: number;
}

interface ABDistribution {
  ab_group: string;
  user_count: number;
}

interface OnboardingFunnel {
  current_step: number;
  users_at_step: number;
  completed_users: number;
}

const COLORS = ['#4CAF50', '#2196F3', '#FF9800', '#9C27B0'];

function App() {
  const [mealActivity, setMealActivity] = useState<MealActivity[]>([]);
  const [abDistribution, setAbDistribution] = useState<ABDistribution[]>([]);
  const [onboardingFunnel, setOnboardingFunnel] = useState<OnboardingFunnel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      const [mealRes, abRes, funnelRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/analytics/daily-meals?days=7`),
        axios.get(`${API_BASE_URL}/api/analytics/ab-distribution`),
        axios.get(`${API_BASE_URL}/api/analytics/onboarding-funnel`),
      ]);

      // Format meal activity data
      const mealData = mealRes.data.map((item: { day: string; meal_count: string }) => ({
        day: new Date(item.day).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        meal_count: parseInt(item.meal_count),
      }));
      setMealActivity(mealData.reverse());

      // Format AB distribution data
      setAbDistribution(
        abRes.data.map((item: { ab_group: string; user_count: string }) => ({
          ab_group: item.ab_group.charAt(0).toUpperCase() + item.ab_group.slice(1),
          user_count: parseInt(item.user_count),
        }))
      );

      // Format onboarding funnel data
      setOnboardingFunnel(
        funnelRes.data.map((item: OnboardingFunnel) => ({
          ...item,
          users_at_step: parseInt(String(item.users_at_step)),
          completed_users: parseInt(String(item.completed_users)),
        }))
      );
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError('Failed to load analytics. Make sure the API server is running on port 3001.');
    } finally {
      setLoading(false);
    }
  };

  const totalUsers = abDistribution.reduce((sum, item) => sum + item.user_count, 0);

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <h2>Loading CalorAI Analytics...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.errorContainer}>
        <h2>Error</h2>
        <p>{error}</p>
        <button onClick={fetchAnalytics} style={styles.retryButton}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>CalorAI Analytics Dashboard</h1>
        <p style={styles.subtitle}>A/B Test Results & User Insights</p>
      </header>

      <div style={styles.statsRow}>
        <div style={styles.statCard}>
          <h3 style={styles.statValue}>{totalUsers}</h3>
          <p style={styles.statLabel}>Total Users</p>
        </div>
        <div style={styles.statCard}>
          <h3 style={styles.statValue}>
            {mealActivity.reduce((sum, item) => sum + item.meal_count, 0)}
          </h3>
          <p style={styles.statLabel}>Meals This Week</p>
        </div>
        <div style={styles.statCard}>
          <h3 style={styles.statValue}>
            {abDistribution.find((d) => d.ab_group === 'Test')?.user_count || 0}
          </h3>
          <p style={styles.statLabel}>Test Group Users</p>
        </div>
        <div style={styles.statCard}>
          <h3 style={styles.statValue}>
            {abDistribution.find((d) => d.ab_group === 'Control')?.user_count || 0}
          </h3>
          <p style={styles.statLabel}>Control Group Users</p>
        </div>
      </div>

      <div style={styles.chartsGrid}>
        {/* Meal Activity Chart */}
        <div style={styles.chartCard}>
          <h2 style={styles.chartTitle}>Daily Meal Activity (Last 7 Days)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={mealActivity}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="meal_count"
                stroke="#4CAF50"
                strokeWidth={2}
                name="Meals Logged"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* A/B Test Distribution */}
        <div style={styles.chartCard}>
          <h2 style={styles.chartTitle}>A/B Test Distribution</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={abDistribution}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ ab_group, percent }) =>
                  `${ab_group}: ${(percent * 100).toFixed(0)}%`
                }
                outerRadius={100}
                fill="#8884d8"
                dataKey="user_count"
              >
                {abDistribution.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Onboarding Funnel */}
        <div style={styles.chartCard}>
          <h2 style={styles.chartTitle}>Onboarding Funnel (Test Group)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={[
                { step: 'Step 1: Goal', users: onboardingFunnel.find((f) => f.current_step >= 1)?.users_at_step || 0 },
                { step: 'Step 2: Meals/Day', users: onboardingFunnel.find((f) => f.current_step >= 2)?.users_at_step || 0 },
                { step: 'Step 3: Complete', users: onboardingFunnel.find((f) => f.current_step >= 3)?.users_at_step || 0 },
              ]}
              layout="vertical"
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="step" type="category" width={120} />
              <Tooltip />
              <Bar dataKey="users" fill="#2196F3" name="Users" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Weekly Summary */}
        <div style={styles.chartCard}>
          <h2 style={styles.chartTitle}>Meal Activity by Day</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={mealActivity}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="meal_count" fill="#FF9800" name="Meals" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <footer style={styles.footer}>
        <p>CalorAI Analytics Dashboard - Powered by n8n + Neon DB + Statsig</p>
        <button onClick={fetchAnalytics} style={styles.refreshButton}>
          Refresh Data
        </button>
      </footer>
    </div>
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '20px',
  },
  loadingContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
  },
  errorContainer: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: '20px',
    padding: '10px 20px',
    backgroundColor: '#4CAF50',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
    fontSize: '16px',
  },
  header: {
    textAlign: 'center',
    marginBottom: '30px',
  },
  title: {
    fontSize: '32px',
    color: '#333',
    marginBottom: '8px',
  },
  subtitle: {
    fontSize: '16px',
    color: '#666',
  },
  statsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px',
    marginBottom: '30px',
  },
  statCard: {
    backgroundColor: 'white',
    borderRadius: '10px',
    padding: '20px',
    textAlign: 'center',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  },
  statValue: {
    fontSize: '36px',
    color: '#4CAF50',
    marginBottom: '8px',
  },
  statLabel: {
    fontSize: '14px',
    color: '#666',
  },
  chartsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))',
    gap: '20px',
  },
  chartCard: {
    backgroundColor: 'white',
    borderRadius: '10px',
    padding: '20px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  },
  chartTitle: {
    fontSize: '18px',
    color: '#333',
    marginBottom: '15px',
  },
  footer: {
    marginTop: '40px',
    textAlign: 'center',
    color: '#666',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refreshButton: {
    padding: '10px 20px',
    backgroundColor: '#2196F3',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
  },
};

export default App;