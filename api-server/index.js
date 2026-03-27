const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Pool } = require('pg');
const { AB_GROUPS, EVENT_NAMES, ERROR_MESSAGES, RATE_LIMIT: RATE_LIMIT_CONFIG } = require('./constants');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3001;

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Helper functions
const getUserId = async (telegram_id) => {
  const result = await pool.query('SELECT id FROM users WHERE telegram_id = $1', [telegram_id]);
  return result.rows.length > 0 ? result.rows[0].id : null;
};

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: RATE_LIMIT_CONFIG.WINDOW_MS,
  max: RATE_LIMIT_CONFIG.MAX_REQUESTS,
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// USERS ENDPOINTS

// Get or create user by Telegram ID
app.post('/api/users/telegram/:telegramId', async (req, res) => {
  const { telegramId } = req.params;
  const { username, ab_group } = req.body;

  try {
    // Check if user exists
    let result = await pool.query('SELECT * FROM users WHERE telegram_id = $1', [telegramId]);

    if (result.rows.length > 0) {
      return res.json(result.rows[0]);
    }

    // Create new user
    result = await pool.query(
      `INSERT INTO users (telegram_id, username, ab_group)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [telegramId, username, ab_group]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error with user:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Update user device token (for push notifications)
app.patch('/api/users/:userId/device-token', async (req, res) => {
  const { userId } = req.params;
  const { device_token } = req.body;

  try {
    const result = await pool.query(
      'UPDATE users SET device_token = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [device_token, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating device token:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// MEALS ENDPOINTS

// Get meals for a user
app.get('/api/users/:userId/meals', async (req, res) => {
  const { userId } = req.params;
  const { limit = 50, offset = 0, date } = req.query;

  try {
    let query = 'SELECT * FROM meals WHERE user_id = $1';
    let params = [userId];

    if (date) {
      query += ' AND logged_at::date = $2';
      params.push(date);
    }

    query += ' ORDER BY logged_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(limit, offset);

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching meals:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Create meal
app.post('/api/users/:userId/meals', async (req, res) => {
  const { userId } = req.params;
  const { description, logged_at } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO meals (user_id, description, logged_at)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [userId, description, logged_at || new Date()]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating meal:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Update meal
app.put('/api/meals/:mealId', async (req, res) => {
  const { mealId } = req.params;
  const { description } = req.body;

  try {
    const result = await pool.query(
      'UPDATE meals SET description = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [description, mealId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Meal not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating meal:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Delete meal
app.delete('/api/meals/:mealId', async (req, res) => {
  const { mealId } = req.params;

  try {
    const result = await pool.query('DELETE FROM meals WHERE id = $1 RETURNING *', [mealId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Meal not found' });
    }

    res.json({ message: 'Meal deleted successfully' });
  } catch (error) {
    console.error('Error deleting meal:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// EVENTS ENDPOINTS

// Log event
app.post('/api/events', async (req, res) => {
  const { user_id, event_name, event_data } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO events (user_id, event_name, event_data)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [user_id, event_name, JSON.stringify(event_data || {})]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error logging event:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Get events (for analytics)
app.get('/api/events', async (req, res) => {
  const { event_name, user_id, start_date, end_date, limit = 100 } = req.query;

  try {
    let query = 'SELECT * FROM events WHERE 1=1';
    let params = [];
    let paramIndex = 1;

    if (event_name) {
      query += ` AND event_name = $${paramIndex}`;
      params.push(event_name);
      paramIndex++;
    }

    if (user_id) {
      query += ` AND user_id = $${paramIndex}`;
      params.push(user_id);
      paramIndex++;
    }

    if (start_date) {
      query += ` AND created_at >= $${paramIndex}`;
      params.push(start_date);
      paramIndex++;
    }

    if (end_date) {
      query += ` AND created_at <= $${paramIndex}`;
      params.push(end_date);
      paramIndex++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramIndex}`;
    params.push(limit);

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// ONBOARDING ENDPOINTS

// Create or update onboarding progress
app.post('/api/users/:userId/onboarding', async (req, res) => {
  const { userId } = req.params;
  const { current_step, health_goal, meals_per_day, completed_at } = req.body;

  try {
    // Check if onboarding record exists
    let result = await pool.query('SELECT * FROM onboarding_progress WHERE user_id = $1', [userId]);

    if (result.rows.length > 0) {
      // Update existing
      result = await pool.query(
        `UPDATE onboarding_progress
         SET current_step = $1, health_goal = $2, meals_per_day = $3, completed_at = $4, updated_at = NOW()
         WHERE user_id = $5
         RETURNING *`,
        [current_step, health_goal, meals_per_day, completed_at, userId]
      );
    } else {
      // Create new
      result = await pool.query(
        `INSERT INTO onboarding_progress (user_id, current_step, health_goal, meals_per_day, completed_at)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [userId, current_step, health_goal, meals_per_day, completed_at]
      );
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error with onboarding progress:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// ANALYTICS ENDPOINTS

// Get A/B test distribution
app.get('/api/analytics/ab-distribution', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        ab_group,
        COUNT(*) as user_count
      FROM users
      GROUP BY ab_group
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching A/B distribution:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Get daily meal counts (last 7 days)
app.get('/api/analytics/daily-meals', async (req, res) => {
  const days = parseInt(req.query.days) || 7;

  try {
    const result = await pool.query(`
      SELECT
        DATE(logged_at) as day,
        COUNT(*) as meal_count
      FROM meals
      WHERE logged_at >= NOW() - INTERVAL '1 day' * $1
      GROUP BY DATE(logged_at)
      ORDER BY day DESC
    `, [days]);

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching daily meal stats:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Get onboarding funnel
app.get('/api/analytics/onboarding-funnel', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        current_step,
        COUNT(*) as users_at_step,
        COUNT(CASE WHEN completed_at IS NOT NULL THEN 1 END) as completed_users
      FROM onboarding_progress
      GROUP BY current_step
      ORDER BY current_step
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching onboarding funnel:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Push notification endpoints

// Get all device tokens
app.get('/api/push/tokens', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, device_token FROM users WHERE device_token IS NOT NULL'
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching device tokens:', error);
    res.status(500).json({ error: 'Database error' });
  }
});


// Fixed /api/telegram/message endpoint - Paste this to replace the existing endpoint

app.post('/api/telegram/message', async (req, res) => {
  const { telegram_id, message, first_name } = req.body;

  try {
    console.log('Received message:', { telegram_id, message, first_name });

    if (!telegram_id || !message) {
      return res.status(400).json({ error: 'Missing telegram_id or message' });
    }

    const command = message.trim().toLowerCase();
    console.log('Parsed command:', command);

    // Handle /start command
    if (command === '/start') {
      let result = await pool.query('SELECT * FROM users WHERE telegram_id = $1', [telegram_id]);

      if (result.rows.length === 0) {
        const ab_group = Math.random() < 0.5 ? 'control' : 'test';
        result = await pool.query(
          'INSERT INTO users (telegram_id, username, ab_group) VALUES ($1, $2, $3) RETURNING id',
          [telegram_id, first_name || 'User', ab_group]
        );

        await pool.query(
          'INSERT INTO events (user_id, event_name, event_data) VALUES ($1, $2, $3)',
          [result.rows[0].id, 'user_created', JSON.stringify({ ab_group })]
        );

        if (ab_group === 'test') {
          return res.json({
            message: `🎉 Welcome to CalorAI, ${first_name}!\n\nYou're in our enhanced onboarding group! Let's get you started:\n\n► Step 1: Try logging your first meal with /meal\n► Step 2: View your meals with /today\n► Step 3: Track your progress with /stats\n\nReady to start your health journey? 🌟`,
            ab_group: 'test'
          });
        } else {
          return res.json({
            message: `Welcome to CalorAI! Use /meal to log your meals, /today to view them, and /stats for insights.`,
            ab_group: 'control'
          });
        }
      } else {
        return res.json({
          message: `Welcome back! Use /meal to log meals, /today to see today's meals, or /stats for your progress.`,
          ab_group: result.rows[0].ab_group
        });
      }
    }

    // Handle /meal command
    if (command.startsWith('/meal ')) {
      const description = message.substring(6).trim();
      if (!description) {
        return res.json({ message: "Please provide a meal description. Example: /meal Breakfast - eggs and toast" });
      }

      let userId = await getUserId(telegram_id);
      if (!userId) {
        const newUser = await pool.query(
          'INSERT INTO users (telegram_id, username, ab_group) VALUES ($1, $2, $3) RETURNING id',
          [telegram_id, first_name || 'User', 'control']
        );
        userId = newUser.rows[0].id;
      }

      const result = await pool.query(
        'INSERT INTO meals (user_id, description) VALUES ($1, $2) RETURNING id, logged_at',
        [userId, description]
      );

      await pool.query(
        'INSERT INTO events (user_id, event_name, event_data) VALUES ($1, $2, $3)',
        [userId, 'meal_logged', JSON.stringify({ meal_id: result.rows[0].id, description })]
      );

      return res.json({
        message: `✅ Meal logged successfully!\n\n📝 ${description}\n⏰ ${new Date(result.rows[0].logged_at).toLocaleString()}\n\nUse /today to see all your meals today.`
      });
    }

    // Handle /today command
    if (command === '/today' || command.startsWith('/today ')) {
      const userId = await getUserId(telegram_id);
      if (!userId) {
        return res.json({ message: "Please use /start first to create your account." });
      }

      const today = new Date().toISOString().split('T')[0];
      const result = await pool.query(
        'SELECT id, description, logged_at FROM meals WHERE user_id = $1 AND DATE(logged_at) = $2 ORDER BY logged_at DESC',
        [userId, today]
      );

      if (result.rows.length === 0) {
        return res.json({ message: "📋 No meals logged today yet.\n\nUse /meal [description] to log your first meal!" });
      }

      let responseMsg = `📋 Today's Meals (${result.rows.length}):\n\n`;
      result.rows.forEach((meal, index) => {
        const time = new Date(meal.logged_at).toLocaleTimeString('en-US', {
          hour: '2-digit', minute: '2-digit'
        });
        responseMsg += `${index + 1}. ${meal.description}\n   ⏰ ${time}\n\n`;
      });

      responseMsg += "Use /meal [description] to log another meal!";
      return res.json({ message: responseMsg });
    }

    // Handle /history command
    if (command === '/history' || command.startsWith('/history ')) {
      const userId = await getUserId(telegram_id);
      if (!userId) {
        return res.json({ message: "Please use /start first to create your account." });
      }

      const result = await pool.query(
        'SELECT id, description, logged_at FROM meals WHERE user_id = $1 ORDER BY logged_at DESC LIMIT 10',
        [userId]
      );

      if (result.rows.length === 0) {
        return res.json({ message: "📋 No meals logged yet.\n\nUse /meal [description] to log your first meal!" });
      }

      let responseMsg = `📋 Recent Meals (${result.rows.length}):\n\n`;
      result.rows.forEach((meal, index) => {
        const date = new Date(meal.logged_at).toLocaleDateString();
        const time = new Date(meal.logged_at).toLocaleTimeString('en-US', {
          hour: '2-digit', minute: '2-digit'
        });
        responseMsg += `${index + 1}. ${meal.description}\n   📅 ${date} at ${time}\n\n`;
      });

      return res.json({ message: responseMsg });
    }

    // Handle /stats command
    if (command === '/stats' || command.startsWith('/stats ')) {
      const userId = await getUserId(telegram_id);
      if (!userId) {
        return res.json({ message: "Please use /start first to create your account." });
      }

      // Run both queries in parallel for better performance
      const [statsResult, todayResult] = await Promise.all([
        pool.query(`
          SELECT
            COUNT(*) as total_meals,
            MAX(logged_at) as last_meal,
            MIN(logged_at) as first_meal
          FROM meals
          WHERE user_id = $1
        `, [userId]),
        pool.query(`
          SELECT COUNT(*) as today_count
          FROM meals
          WHERE user_id = $1 AND DATE(logged_at) = CURRENT_DATE
        `, [userId])
      ]);

      const stats = statsResult.rows[0];
      const todayCount = todayResult.rows[0].today_count;

      if (stats.total_meals == 0) {
        return res.json({ message: "📊 No stats yet!\n\nUse /meal [description] to start tracking your meals." });
      }

      const daysSinceFirst = Math.ceil((new Date() - new Date(stats.first_meal)) / (1000 * 60 * 60 * 24));
      const avgPerDay = (stats.total_meals / daysSinceFirst).toFixed(1);

      let responseMsg = `📊 Your CalorAI Stats:\n\n`;
      responseMsg += `🍽️ Total meals logged: ${stats.total_meals}\n`;
      responseMsg += `📅 Today's meals: ${todayCount}\n`;
      responseMsg += `📈 Average per day: ${avgPerDay}\n`;
      responseMsg += `🗓️ Tracking for: ${daysSinceFirst} days\n`;
      responseMsg += `⏰ Last meal: ${new Date(stats.last_meal).toLocaleString()}\n\n`;
      responseMsg += `Keep it up! 🌟`;

      return res.json({ message: responseMsg });
    }

    // Handle /delete command
    if (command.startsWith('/delete ')) {
      const userId = await getUserId(telegram_id);
      if (!userId) {
        return res.json({ message: "Please use /start first to create your account." });
      }

      const mealId = command.substring(8).trim();
      if (!mealId) {
        return res.json({ message: "Please provide a valid meal ID. Use /today to see meal IDs." });
      }

      const result = await pool.query(
        'DELETE FROM meals WHERE id = $1::uuid AND user_id = $2 RETURNING description',
        [mealId, userId]
      );

      if (result.rows.length === 0) {
        return res.json({ message: "❌ Meal not found or you don't have permission to delete it." });
      }

      return res.json({ message: `✅ Deleted meal: ${result.rows[0].description}` });
    }

    // Unknown command
    return res.json({
      message: "🤖 I don't understand that command.\n\nAvailable commands:\n• /start - Welcome message\n• /meal [description] - Log a meal\n• /today - See today's meals\n• /history - See recent meals\n• /stats - View your statistics\n• /delete [id] - Delete a meal"
    });

  } catch (error) {
    console.error('Telegram message error:', error);
    res.status(500).json({ error: 'Database error' });
  }
});


// Error handling middleware
app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(port, '0.0.0.0', () => {
  console.log(`CalorAI API server running on http://0.0.0.0:${port}`);
  console.log(`Health check: http://0.0.0.0:${port}/health`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  pool.end(() => {
    process.exit(0);
  });
});