# A/B Test Evaluation Plan: Onboarding Flow Experiment

## Experiment Overview

**Hypothesis**: Introducing a structured 3-step onboarding flow will improve user retention compared to a generic welcome message.

**Experiment Name**: `onboarding_flow_test`

**Duration**: 30 days (minimum for statistical significance)

**Sample Size Target**: 1,000 users per group (2,000 total)

---

## Group Definitions

### Control Group (50%)
- Receives a single generic welcome message
- Message: "Welcome to CalorAI! Log your meals with /meal to get started."
- No guided onboarding steps

### Test Group (50%)
- Goes through a 3-step guided onboarding flow:
  1. **Step 1**: "Welcome! What's your health goal?" (Weight Loss / Muscle Gain / Maintain)
  2. **Step 2**: "How many meals do you typically eat per day?" (2 / 3 / 4+)
  3. **Step 3**: "Great! You're all set. Log your first meal with /meal"
- User preferences are stored for potential personalization

---

## Metrics Framework

### Primary Metric (North Star)
| Metric | Definition | Target |
|--------|------------|--------|
| **Day-3 Return Rate** | % of users who return and interact with the bot on Day 3 after signup | +5% relative improvement |

**Rationale**: Day-3 return rate is a leading indicator that correlates strongly with long-term retention. It's measurable within days rather than waiting 30-60 days for true retention data.

### Guardrail Metrics
| Metric | Definition | Threshold |
|--------|------------|-----------|
| **Bot Block Rate** | % of users who block the bot within 7 days | Must not increase by >0.5% |
| **Error Rate** | % of interactions resulting in errors | Must not increase by >1% |

**Rationale**: Guardrail metrics ensure the experiment doesn't cause unintended negative effects. An aggressive onboarding flow could annoy users and increase blocks.

### Secondary Metrics
| Metric | Definition | Expected Direction |
|--------|------------|-------------------|
| **Day-7 Return Rate** | % of users returning on Day 7 | Increase |
| **Onboarding Completion Rate** | % of test group users completing all 3 steps | >70% target |
| **Meals Logged (Week 1)** | Avg meals logged per user in first 7 days | Increase |
| **Time to First Meal** | Time between signup and first meal logged | Decrease |

---

## Pre-Committed Decision Framework

### Ship Criteria (Roll out test variant to 100%)
All of the following must be true:
1. Day-3 return rate shows statistically significant improvement (p < 0.05)
2. Relative improvement is ≥5%
3. Bot block rate does not increase by more than 0.5%
4. Error rate does not increase by more than 1%

### Iterate Criteria (Modify and re-test)
If any of the following:
1. Day-3 return rate improvement is positive but <5%
2. Onboarding completion rate is <50%
3. Secondary metrics show mixed signals

### Kill Criteria (Revert to control)
If any of the following:
1. Day-3 return rate is flat or negative
2. Bot block rate increases by >1%
3. Significant increase in negative user feedback

---

## Event Tracking

### Events Logged
| Event Name | Trigger | Data Captured |
|------------|---------|---------------|
| `user_assigned` | User starts bot | `group`, `timestamp` |
| `onboarding_step_completed` | User completes onboarding step | `step_number`, `response`, `timestamp` |
| `onboarding_completed` | User finishes all onboarding | `duration_seconds`, `timestamp` |
| `meal_logged` | User logs a meal | `meal_id`, `timestamp` |
| `user_returned` | User interacts on day N | `day_n`, `timestamp` |
| `bot_blocked` | User blocks bot | `timestamp` |

### Analytics Queries (Supabase SQL)

```sql
-- Day-3 Return Rate by Group
WITH user_signups AS (
  SELECT
    u.id,
    u.ab_group,
    u.created_at::date as signup_date
  FROM users u
),
day3_returns AS (
  SELECT DISTINCT
    e.user_id,
    e.created_at::date as return_date
  FROM events e
  WHERE e.event_name IN ('meal_logged', 'user_returned')
)
SELECT
  us.ab_group,
  COUNT(DISTINCT us.id) as total_users,
  COUNT(DISTINCT CASE
    WHEN d3.return_date = us.signup_date + interval '3 days'
    THEN us.id
  END) as returned_day3,
  ROUND(
    COUNT(DISTINCT CASE
      WHEN d3.return_date = us.signup_date + interval '3 days'
      THEN us.id
    END)::numeric / COUNT(DISTINCT us.id) * 100, 2
  ) as day3_return_rate
FROM user_signups us
LEFT JOIN day3_returns d3 ON us.id = d3.user_id
GROUP BY us.ab_group;
```

---

## Statistical Methodology

- **Test Type**: Two-proportion z-test
- **Significance Level**: α = 0.05
- **Power**: 80%
- **Minimum Detectable Effect**: 5% relative improvement
- **Sample Size Calculation**: ~1,000 users per group required

---

## Timeline

| Week | Milestone |
|------|-----------|
| Week 1 | Launch experiment, monitor error rates |
| Week 2 | First look at Day-3 metrics (do not make decisions) |
| Week 3 | Review secondary metrics |
| Week 4 | Statistical significance check, make ship/iterate/kill decision |

---

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Onboarding feels intrusive | Increased blocks | Keep to 3 steps max, allow skip option |
| Technical errors in flow | Poor user experience | Thorough testing, fallback to control experience |
| Selection bias | Invalid results | Use Statsig for randomization, verify balance |

---

## Appendix: Statsig Configuration

1. Create experiment `onboarding_flow_test`
2. Set allocation: 100% of eligible users
3. Set variants:
   - `control`: 50%
   - `test`: 50%
4. Primary metric: `day_3_return_rate`
5. Enable exposure logging
