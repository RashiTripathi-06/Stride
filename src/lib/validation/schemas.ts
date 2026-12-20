import { z } from 'zod';

export const prioritySchema = z.object({
  title: z.string().trim().min(1, 'Priority title is required').max(140, 'Keep under 140 characters'),
});

export const taskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(160, 'Keep under 160 characters'),
  description: z.string().max(1000).optional().default(''),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  status: z.enum(['pending', 'in_progress', 'completed', 'cancelled']).default('pending'),
  due_date: z.string().nullable().optional(),
  scheduled_time: z.string().nullable().optional(),
  category_id: z.string().uuid().nullable().optional(),
});

export const plannedActivitySchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date'),
    title: z.string().trim().min(1, 'Title is required').max(160),
    description: z.string().max(1000).optional().default(''),
    category_id: z.string().uuid().nullable().optional(),
    time_block_id: z.string().uuid().nullable().optional(),
    task_id: z.string().uuid().nullable().optional(),
    start_time: z.string().nullable().optional(),
    end_time: z.string().nullable().optional(),
    expected_duration_minutes: z.coerce
      .number()
      .int()
      .min(0, 'Duration cannot be negative')
      .max(1440, 'Cannot exceed 24 hours'),
    status: z.enum(['planned', 'in_progress', 'completed', 'partial', 'cancelled']).default('planned'),
    is_dsa: z.boolean().default(false),
  })
  .refine(
    (data) => {
      if (data.start_time && data.end_time) {
        return data.end_time >= data.start_time;
      }
      return true;
    },
    { message: 'End time cannot precede start time', path: ['end_time'] }
  );

export const activityLogSchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date'),
    title: z.string().trim().min(1, 'Title is required').max(160),
    description: z.string().max(1000).optional().default(''),
    category_id: z.string().uuid().nullable().optional(),
    time_block_id: z.string().uuid().nullable().optional(),
    planned_activity_id: z.string().uuid().nullable().optional(),
    start_time: z.string().nullable().optional(),
    end_time: z.string().nullable().optional(),
    duration_minutes: z.coerce
      .number()
      .int()
      .min(1, 'Duration must be at least 1 minute')
      .max(1440, 'Cannot exceed 24 hours'),
  })
  .refine(
    (data) => {
      if (data.start_time && data.end_time) {
        return new Date(data.end_time).getTime() >= new Date(data.start_time).getTime();
      }
      return true;
    },
    { message: 'End time cannot precede start time', path: ['end_time'] }
  );

export const dsaSessionSchema = z.object({
  session_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date'),
  duration_minutes: z.coerce
    .number()
    .int()
    .min(1, 'Duration must be at least 1 minute')
    .max(1440, 'Cannot exceed 24 hours'),
  session_type: z.enum([
    'learning_concepts',
    'solving_problems',
    'revising_concepts',
    'timed_practice',
    'mock_interview',
    'contest_practice',
  ]),
  questions_completed: z.coerce
    .number()
    .int()
    .min(0, 'Question count cannot be negative')
    .max(500, 'Value seems too large'),
  notes: z.string().max(4000).optional().default(''),
  topic_ids: z.array(z.string().uuid()).optional().default([]),
});

export const dailyReviewSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  went_well: z.string().max(2000).default(''),
  struggled_with: z.string().max(2000).default(''),
  improve_tomorrow: z.string().max(2000).default(''),
});

export const timeBlockSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(40),
    start_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Use HH:MM format'),
    end_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Use HH:MM format'),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Valid hex color required'),
  })
  .refine((d) => d.end_time > d.start_time, {
    message: 'End time must be after start time',
    path: ['end_time'],
  });

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(40),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Valid hex color required'),
});

export const settingsSchema = z.object({
  full_name: z.string().trim().min(1, 'Name is required').max(80),
  theme: z.enum(['system', 'light', 'dark']),
  daily_dsa_target_minutes: z.coerce.number().int().min(0).max(1440),
  daily_productivity_target_minutes: z.coerce.number().int().min(0).max(1440),
  daily_question_target: z.coerce.number().int().min(0).max(100),
  default_focus_minutes: z.coerce.number().int().min(5).max(240),
  preferred_study_days: z.array(z.number().int().min(0).max(6)),
});

export const legacyBackupSchema = z.object({
  planned: z
    .array(
      z.object({
        id: z.string(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        block: z.string(),
        modeId: z.string(),
        title: z.string().min(1),
      })
    )
    .optional()
    .default([]),
  logged: z
    .array(
      z.object({
        id: z.string(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        block: z.string(),
        modeId: z.string(),
        title: z.string().min(1),
        duration: z.number().nonnegative(),
      })
    )
    .optional()
    .default([]),
  todos: z
    .array(
      z.object({
        id: z.string(),
        text: z.string().min(1),
        done: z.boolean(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      })
    )
    .optional()
    .default([]),
  mits: z
    .array(
      z.object({
        id: z.string(),
        text: z.string().min(1),
        done: z.boolean(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      })
    )
    .optional()
    .default([]),
  profile: z.object({ name: z.string() }).nullable().optional(),
});
