'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import examsData from '@/data/exams.json';
import studyPlanData from '@/data/studyPlan.json';
import scheduleData from '@/data/schedule.json';

const STORAGE_KEYS = {
  progress: 'harshitha-exam-progress',
  offers: 'harshitha-daily-offers'
};

export default function Home() {
  const [progress, setProgress] = useState({});
  const [dailyOffers, setDailyOffers] = useState({});
  const [selectedDay, setSelectedDay] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const savedProgress = localStorage.getItem(STORAGE_KEYS.progress);
      const savedOffers = localStorage.getItem(STORAGE_KEYS.offers);
      if (savedProgress) setProgress(JSON.parse(savedProgress));
      if (savedOffers) setDailyOffers(JSON.parse(savedOffers));
    } catch (e) {
      console.error('Error loading saved data:', e);
    }
  }, []);

  const today = useMemo(() => mounted ? new Date() : null, [mounted]);
  const todayStr = today ? today.toISOString().split('T')[0] : '';

  const isToday = useCallback((dateStr) => {
    if (!today) return false;
    return new Date(dateStr).toDateString() === today.toDateString();
  }, [today]);

  const getExamBySubject = (subjectName) => examsData.find(e => e.subject.toLowerCase() === subjectName.toLowerCase());
  const isLanguage = (subject) => /Sanskrit|English/i.test(subject);

  const todayPlan = useMemo(() => studyPlanData.find(d => isToday(d.date)), [isToday]);
  const todayExam = useMemo(() => todayPlan ? getExamBySubject(todayPlan.subject) : null, [todayPlan]);

  const toggleTopic = (examId, topic) => {
    const newProgress = { ...progress };
    if (!newProgress[examId]) newProgress[examId] = [];

    const isRemoving = newProgress[examId].includes(topic);

    if (isRemoving) {
      newProgress[examId] = newProgress[examId].filter(t => t !== topic);
      if (todayExam && examId === todayExam.id && dailyOffers[todayStr]) {
        const newOffers = { ...dailyOffers };
        delete newOffers[todayStr];
        setDailyOffers(newOffers);
        localStorage.setItem(STORAGE_KEYS.offers, JSON.stringify(newOffers));
      }
    } else {
      newProgress[examId].push(topic);
    }

    setProgress(newProgress);
    localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(newProgress));
  };

  const claimOffer = (type) => {
    const newOffers = { ...dailyOffers, [todayStr]: type };
    setDailyOffers(newOffers);
    localStorage.setItem(STORAGE_KEYS.offers, JSON.stringify(newOffers));
  };

  const calculateDaysLeft = (dateStr) => {
    if (!today) return 0;
    const examDate = new Date(dateStr);
    const diffTime = examDate.setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const getStatusColor = (days) => {
    if (days < 0) return '#94a3b8';
    if (days <= 3) return '#fb7185';
    if (days <= 7) return '#f472b6';
    return '#c084fc';
  };

  const getTimeForTopic = (topic) => {
    if (topic === "LAQ's") return "3 hrs";
    if (topic === "SAQ's") return "2 hrs";
    if (topic === "VSAQ's") return "1 hr";
    return "";
  };

  const totalPossibleTopics = examsData.reduce((acc, e) => acc + e.topics.length, 0);
  const completedTopicsCount = Object.values(progress).reduce((acc, t) => acc + t.length, 0);
  const overallProgress = Math.round((completedTopicsCount / totalPossibleTopics) * 100) || 0;

  const nextExam = useMemo(() => {
    if (!today) return examsData[0];
    return examsData.filter(e => new Date(e.date) >= today).sort((a, b) => new Date(a.date) - new Date(b.date))[0];
  }, [today]);

  const selectedExam = selectedDay ? getExamBySubject(selectedDay.subject) : null;

  const isOfferUnlocked = todayExam && !isLanguage(todayExam.subject) &&
    progress[todayExam.id]?.includes("VSAQ's") &&
    progress[todayExam.id]?.includes("SAQ's") &&
    progress[todayExam.id]?.includes("LAQ's");

  const todayOfferClaimed = dailyOffers[todayStr];

  const getModifiedSchedule = () => {
    if (!todayOfferClaimed) return scheduleData;

    if (todayOfferClaimed === 'sleep') {
      return [
        { time: "5:00-7:30", activity: "Study" },
        { time: "7:30-10:00", activity: "Breakfast" },
        { time: "10:00-12:00", activity: "Study" },
        { time: "12:00-1:00", activity: "Lunch" },
        { time: "1:00-3:00", activity: "Study" },
        { time: "3:00-5:00", activity: "🎁 Sleep!" },
        { time: "5:00-8:00", activity: "Study" },
        { time: "8:00-9:00", activity: "Dinner" },
        { time: "9:00-12:00", activity: "Study" },
        { time: "12:00-1:00", activity: "Phone" }
      ];
    } else if (todayOfferClaimed === 'phone') {
      return [
        { time: "5:00-7:30", activity: "Study" },
        { time: "7:30-10:00", activity: "Breakfast" },
        { time: "10:00-12:00", activity: "Study" },
        { time: "12:00-1:00", activity: "Lunch" },
        { time: "1:00-3:00", activity: "Study" },
        { time: "3:00-4:00", activity: "Sleep" },
        { time: "4:00-8:00", activity: "Study" },
        { time: "8:00-9:00", activity: "Dinner" },
        { time: "9:00-11:00", activity: "Study" },
        { time: "11:00-1:00", activity: "🎁 Phone!" }
      ];
    }
    return scheduleData;
  };

  const displaySchedule = getModifiedSchedule();

  if (!mounted) {
    return (
      <main style={{ padding: '2rem', textAlign: 'center', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: '#f472b6', fontSize: '1.5rem', fontWeight: '600' }}>Loading...</div>
      </main>
    );
  }

  return (
    <main style={{ padding: '0.75rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <header style={{ marginBottom: '1rem', textAlign: 'center', padding: '0.5rem' }}>
        <h1 style={{ fontSize: 'clamp(1.3rem, 5vw, 2rem)', fontWeight: '800', background: 'linear-gradient(135deg, #f472b6, #c084fc, #fda4af)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          EXCLUSIVE FOR HARSHITHA
        </h1>
      </header>

      {/* Offer Section */}
      {isOfferUnlocked && !todayOfferClaimed && (
        <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1rem', border: '2px solid #22c55e', background: 'linear-gradient(135deg, rgba(34,197,94,0.15), rgba(192,132,252,0.1))' }}>
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: '800', color: '#22c55e', marginBottom: '0.5rem' }}>🎉 6 HOURS DONE!</h2>
            <p style={{ color: '#fda4af', fontSize: '0.75rem', marginBottom: '0.75rem' }}>Choose reward:</p>
            <div className="reward-buttons" style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button onClick={() => claimOffer('sleep')} style={{ padding: '0.6rem 1rem', borderRadius: '0.6rem', background: 'linear-gradient(135deg, #c084fc, #a855f7)', border: 'none', color: '#fff', fontWeight: '700', fontSize: '0.75rem', cursor: 'pointer', flex: '1', minWidth: '120px' }}>
                😴 Extra Sleep
              </button>
              <button onClick={() => claimOffer('phone')} style={{ padding: '0.6rem 1rem', borderRadius: '0.6rem', background: 'linear-gradient(135deg, #f472b6, #ec4899)', border: 'none', color: '#fff', fontWeight: '700', fontSize: '0.75rem', cursor: 'pointer', flex: '1', minWidth: '120px' }}>
                📱 Extra Phone
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Claimed Offer */}
      {todayOfferClaimed && (
        <div className="glass-panel" style={{ padding: '0.75rem', marginBottom: '1rem', border: '2px solid #22c55e', textAlign: 'center' }}>
          <p style={{ color: '#22c55e', fontWeight: '700', fontSize: '0.8rem' }}>
            🎁 {todayOfferClaimed === 'sleep' ? '😴 Sleep 3-5PM' : '📱 Phone 11PM-1AM'}
          </p>
          <p style={{ color: '#94a3b8', fontSize: '0.6rem', marginTop: '0.2rem' }}>Uncheck task to cancel</p>
        </div>
      )}

      {/* Today's Goal */}
      {todayPlan && todayExam && !isLanguage(todayExam.subject) && (
        <div className="glass-panel" style={{ padding: '0.75rem', marginBottom: '1rem', border: '1px solid rgba(244,114,182,0.3)' }}>
          <h2 style={{ fontSize: '0.8rem', fontWeight: '700', color: '#f472b6', marginBottom: '0.6rem' }}>🎯 {todayExam.subject}</h2>
          <div className="goal-buttons" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {["VSAQ's", "SAQ's", "LAQ's"].map(topic => {
              const isDone = progress[todayExam.id]?.includes(topic);
              return (
                <div key={topic} onClick={() => toggleTopic(todayExam.id, topic)} style={{ flex: '1', minWidth: '80px', padding: '0.6rem', borderRadius: '0.5rem', cursor: 'pointer', background: isDone ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.03)', border: `2px solid ${isDone ? '#22c55e' : 'rgba(244,114,182,0.15)'}`, textAlign: 'center', transition: 'all 0.2s' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: '700', color: isDone ? '#22c55e' : '#fff' }}>{isDone ? '✓ ' : ''}{topic}</div>
                  <div style={{ fontSize: '0.55rem', color: '#94a3b8' }}>{getTimeForTopic(topic)}</div>
                </div>
              );
            })}
          </div>
          <p style={{ fontSize: '0.55rem', color: '#94a3b8', marginTop: '0.5rem', textAlign: 'center' }}>
            {isOfferUnlocked && !todayOfferClaimed ? '🎉 Claim above!' : todayOfferClaimed ? '✅ Claimed!' : 'Complete all for reward'}
          </p>
        </div>
      )}

      {/* Schedule */}
      <div className="glass-panel" style={{ padding: '0.75rem', marginBottom: '1rem', border: '2px solid rgba(244,114,182,0.25)' }}>
        <h2 style={{ fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.5rem', color: '#f472b6', textAlign: 'center' }}>
          ⏰ {todayOfferClaimed ? 'MODIFIED ' : ''}SCHEDULE
        </h2>
        <div className="schedule-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '0.35rem' }}>
          {displaySchedule.map((slot, i) => {
            const isStudy = slot.activity === 'Study';
            const isBonus = slot.activity.includes('🎁');
            return (
              <div key={i} style={{ background: isBonus ? 'rgba(34,197,94,0.2)' : isStudy ? 'rgba(244,114,182,0.15)' : 'rgba(255,255,255,0.02)', border: `1px solid ${isBonus ? '#22c55e' : isStudy ? 'rgba(244,114,182,0.35)' : 'rgba(255,255,255,0.06)'}`, borderRadius: '0.4rem', padding: '0.4rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.1rem' }}>
                <span style={{ fontWeight: '700', fontSize: '0.55rem', color: isBonus ? '#22c55e' : isStudy ? '#f472b6' : '#fda4af' }}>{slot.time}</span>
                <span style={{ color: isBonus ? '#22c55e' : isStudy ? '#fff' : '#94a3b8', fontSize: '0.5rem', fontWeight: '600' }}>{slot.activity}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Grid */}
      <div className="main-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '0.75rem', marginBottom: '1rem' }}>
        {/* Roadmap */}
        <div className="glass-panel" style={{ padding: '0.75rem', alignSelf: 'start' }}>
          <h2 style={{ fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.4rem', color: '#f472b6' }}>📅 Roadmap</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', maxHeight: '300px', overflowY: 'auto' }}>
            {studyPlanData.map((day) => {
              const isTodayDate = isToday(day.date);
              const isSelected = selectedDay?.date === day.date;
              return (
                <div key={day.date} onClick={() => setSelectedDay(isSelected ? null : day)} style={{ padding: '0.5rem', cursor: 'pointer', borderRadius: '0.4rem', borderLeft: isTodayDate ? '3px solid #f472b6' : isSelected ? '3px solid #c084fc' : '1px solid rgba(244,114,182,0.1)', background: isSelected ? 'rgba(192,132,252,0.12)' : isTodayDate ? 'rgba(244,114,182,0.08)' : 'transparent', transition: 'all 0.2s' }}>
                  <div style={{ fontSize: '0.5rem', color: isTodayDate ? '#f472b6' : '#fda4af', fontWeight: isTodayDate ? '800' : '500', textTransform: 'uppercase' }}>
                    {new Date(day.date).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })} {isTodayDate && "✨"}
                  </div>
                  <div style={{ fontSize: '0.75rem', fontWeight: '700', color: isSelected ? '#c084fc' : '#fff' }}>{day.subject}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Detail / Grid */}
        <div>
          {selectedDay && selectedExam ? (
            <div className="glass-panel" style={{ padding: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <div>
                  <h2 style={{ fontSize: '1rem', fontWeight: '800', color: '#c084fc' }}>{selectedExam.subject}</h2>
                  <p style={{ color: '#94a3b8', fontSize: '0.6rem' }}>{calculateDaysLeft(selectedExam.date)}D left</p>
                </div>
                <button onClick={() => setSelectedDay(null)} style={{ background: 'rgba(244,114,182,0.1)', border: '1px solid rgba(244,114,182,0.25)', color: '#f472b6', padding: '0.3rem 0.6rem', borderRadius: '0.3rem', cursor: 'pointer', fontSize: '0.6rem', fontWeight: '600' }}>✕</button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {selectedExam.topics.map(topic => {
                  const isDone = progress[selectedExam.id]?.includes(topic);
                  const isLang = isLanguage(selectedExam.subject);
                  return (
                    <div key={topic} onClick={() => toggleTopic(selectedExam.id, topic)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.75rem', borderRadius: '0.5rem', cursor: 'pointer', background: isDone ? 'linear-gradient(135deg, rgba(244,114,182,0.2), rgba(192,132,252,0.1))' : 'rgba(255,255,255,0.02)', border: `2px solid ${isDone ? '#f472b6' : 'rgba(244,114,182,0.12)'}`, transition: 'all 0.2s' }}>
                      <div>
                        <span style={{ fontSize: '0.85rem', fontWeight: '700', color: isDone ? '#f472b6' : '#fff' }}>{isDone ? '✓ ' : ''}{topic}</span>
                        {!isLang && getTimeForTopic(topic) && <span style={{ marginLeft: '0.4rem', fontSize: '0.6rem', color: '#94a3b8' }}>{getTimeForTopic(topic)}</span>}
                      </div>
                      <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: isDone ? '#f472b6' : 'transparent', border: `2px solid ${isDone ? '#f472b6' : 'rgba(244,114,182,0.3)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '0.6rem' }}>{isDone && '✓'}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              <h2 style={{ fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.5rem', color: '#c084fc' }}>🌸 Milestones</h2>
              <div className="milestones-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.5rem' }}>
                {examsData.map((exam) => {
                  const daysLeft = calculateDaysLeft(exam.date);
                  const isLang = isLanguage(exam.subject);
                  return (
                    <div key={exam.id} className="glass-card" style={{ padding: '0.6rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                        <div>
                          <h3 style={{ fontSize: '0.85rem', fontWeight: '700', color: '#fff' }}>{exam.subject}</h3>
                          <p style={{ color: '#fda4af', fontSize: '0.5rem' }}>{new Date(exam.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                        </div>
                        <div style={{ color: getStatusColor(daysLeft), fontSize: '0.5rem', fontWeight: '900' }}>{daysLeft < 0 ? 'DONE' : `${daysLeft}D`}</div>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                        {exam.topics.map(topic => (
                          <button key={topic} onClick={() => toggleTopic(exam.id, topic)} style={{ padding: '0.25rem 0.4rem', borderRadius: '0.3rem', fontSize: '0.5rem', fontWeight: '700', cursor: 'pointer', background: progress[exam.id]?.includes(topic) ? 'rgba(244,114,182,0.2)' : 'rgba(255,255,255,0.03)', color: progress[exam.id]?.includes(topic) ? '#f472b6' : '#fda4af', border: `1px solid ${progress[exam.id]?.includes(topic) ? '#f472b1' : 'rgba(244,114,182,0.1)'}` }}>
                            {progress[exam.id]?.includes(topic) ? '✨' : ''}{topic}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Stats */}
      <div className="glass-panel hero-stats" style={{ padding: '1rem', marginBottom: '1rem', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', textAlign: 'center' }}>
        <div>
          <p style={{ color: '#fda4af', fontSize: '0.55rem', fontWeight: '700', letterSpacing: '0.05em' }}>PROGRESS</p>
          <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#f472b6' }}>{overallProgress}%</div>
        </div>
        {nextExam && (
          <div>
            <p style={{ color: '#fda4af', fontSize: '0.55rem', fontWeight: '700', letterSpacing: '0.05em' }}>NEXT</p>
            <div style={{ fontSize: '0.85rem', fontWeight: '700', color: '#fff' }}>{nextExam.subject}</div>
            <div style={{ color: getStatusColor(calculateDaysLeft(nextExam.date)), fontWeight: '800', fontSize: '0.7rem' }}>{calculateDaysLeft(nextExam.date)}D</div>
          </div>
        )}
        <div>
          <p style={{ color: '#fda4af', fontSize: '0.55rem', fontWeight: '700', letterSpacing: '0.05em' }}>DONE</p>
          <div style={{ fontSize: '0.85rem', fontWeight: '700', color: '#fff' }}>{completedTopicsCount}/{totalPossibleTopics}</div>
        </div>
      </div>

      <footer style={{ textAlign: 'center', padding: '0.75rem', color: '#fda4af', opacity: 0.4, fontSize: '0.6rem' }}>© 2026 FOR HARSHITHA 🌸</footer>
    </main>
  );
}
