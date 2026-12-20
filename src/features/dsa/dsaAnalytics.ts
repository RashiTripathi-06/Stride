import { format, subDays } from 'date-fns';
import { calculateStreak, getWeekDateRange, parseLocalDate, todayISO } from '@/lib/utils/date';
import { DSA_SESSION_TYPE_MAP, type DsaSession } from '@/types/domain';
import type { DsaSessionType } from '@/types/database';

export interface DsaSummaryMetrics {
  totalMinutes: number;
  totalHours: number;
  weeklyMinutes: number;
  weeklyHours: number;
  monthlyMinutes: number;
  monthlyHours: number;
  totalQuestions: number;
  weeklyQuestions: number;
  totalSessions: number;
  avgQuestionsPerSession: number;
  consistencyStreak: number;
  activeDaysLast30: number;
  todayMinutes: number;
  todayQuestions: number;
  bySessionType: Array<{ type: DsaSessionType; label: string; minutes: number; sessions: number }>;
  byTopic: Array<{ topicId: string; name: string; minutes: number; sessions: number }>;
}

export function computeDsaMetrics(
  sessions: DsaSession[],
  referenceDate: string = todayISO()
): DsaSummaryMetrics {
  const week = getWeekDateRange(referenceDate);
  const monthPrefix = referenceDate.slice(0, 7);
  const thirtyDaysAgo = format(subDays(parseLocalDate(referenceDate), 29), 'yyyy-MM-dd');

  let totalMinutes = 0;
  let weeklyMinutes = 0;
  let monthlyMinutes = 0;
  let totalQuestions = 0;
  let weeklyQuestions = 0;
  let todayMinutes = 0;
  let todayQuestions = 0;

  const activeDates = new Set<string>();
  const activeDatesLast30 = new Set<string>();
  const typeAgg = new Map<DsaSessionType, { minutes: number; sessions: number }>();
  const topicAgg = new Map<string, { name: string; minutes: number; sessions: number }>();

  for (const s of sessions) {
    totalMinutes += s.duration_minutes;
    totalQuestions += s.questions_completed;
    activeDates.add(s.session_date);

    if (s.session_date >= thirtyDaysAgo && s.session_date <= referenceDate) {
      activeDatesLast30.add(s.session_date);
    }

    if (s.session_date >= week.start && s.session_date <= week.end) {
      weeklyMinutes += s.duration_minutes;
      weeklyQuestions += s.questions_completed;
    }

    if (s.session_date.startsWith(monthPrefix)) {
      monthlyMinutes += s.duration_minutes;
    }

    if (s.session_date === referenceDate) {
      todayMinutes += s.duration_minutes;
      todayQuestions += s.questions_completed;
    }

    const prevType = typeAgg.get(s.session_type) ?? { minutes: 0, sessions: 0 };
    typeAgg.set(s.session_type, {
      minutes: prevType.minutes + s.duration_minutes,
      sessions: prevType.sessions + 1,
    });

    for (const topic of s.topics) {
      const prevTopic = topicAgg.get(topic.id) ?? { name: topic.name, minutes: 0, sessions: 0 };
      topicAgg.set(topic.id, {
        name: topic.name,
        minutes: prevTopic.minutes + s.duration_minutes,
        sessions: prevTopic.sessions + 1,
      });
    }
  }

  const totalSessions = sessions.length;

  return {
    totalMinutes,
    totalHours: Number((totalMinutes / 60).toFixed(1)),
    weeklyMinutes,
    weeklyHours: Number((weeklyMinutes / 60).toFixed(1)),
    monthlyMinutes,
    monthlyHours: Number((monthlyMinutes / 60).toFixed(1)),
    totalQuestions,
    weeklyQuestions,
    totalSessions,
    avgQuestionsPerSession:
      totalSessions > 0 ? Number((totalQuestions / totalSessions).toFixed(1)) : 0,
    consistencyStreak: calculateStreak(activeDates, referenceDate),
    activeDaysLast30: activeDatesLast30.size,
    todayMinutes,
    todayQuestions,
    bySessionType: Array.from(typeAgg.entries())
      .map(([type, v]) => ({
        type,
        label: DSA_SESSION_TYPE_MAP[type].shortLabel,
        minutes: v.minutes,
        sessions: v.sessions,
      }))
      .sort((a, b) => b.minutes - a.minutes),
    byTopic: Array.from(topicAgg.entries())
      .map(([topicId, v]) => ({
        topicId,
        name: v.name,
        minutes: v.minutes,
        sessions: v.sessions,
      }))
      .sort((a, b) => b.minutes - a.minutes),
  };
}
