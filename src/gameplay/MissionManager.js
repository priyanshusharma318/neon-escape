export const MISSIONS = [
  {
    id: 'm01',
    code: 'MISSION 01',
    title: 'FIRST BREACH',
    description: 'Survive for 60 seconds in a single run.',
    target: 60,
    unit: 's',
    rewardCredits: 350,
    getProgress: (stats, run) => Math.max(stats.bestSurvivalTime, run ? run.duration : 0),
  },
  {
    id: 'm02',
    code: 'MISSION 02',
    title: 'DATA SCAVENGER',
    description: 'Collect 20 credit chips across your runs.',
    target: 20,
    unit: 'chips',
    rewardCredits: 400,
    getProgress: (stats) => stats.totalCreditsCollected,
  },
  {
    id: 'm03',
    code: 'MISSION 03',
    title: 'RAZOR EDGE',
    description: 'Perform 10 near misses in total.',
    target: 10,
    unit: 'near misses',
    rewardCredits: 500,
    getProgress: (stats) => stats.totalNearMisses,
  },
  {
    id: 'm04',
    code: 'MISSION 04',
    title: 'HIGH PRIORITY',
    description: 'Reach Wanted Level 3 during a chase.',
    target: 3,
    unit: 'wanted',
    rewardCredits: 600,
    getProgress: (stats, run) => Math.max(stats.maxWantedReached, run ? run.maxWanted : 1),
  },
  {
    id: 'm05',
    code: 'MISSION 05',
    title: 'IRON PHANTOM',
    description: 'Survive 120 seconds without destroying your vehicle.',
    target: 120,
    unit: 's',
    rewardCredits: 900,
    getProgress: (stats, run) => Math.max(stats.bestSurvivalTime, run ? run.duration : 0),
  },
  {
    id: 'm06',
    code: 'MISSION 06',
    title: 'LEVEL 5 FUGITIVE',
    description: 'Survive 20 seconds under Wanted Level 5 pursuit.',
    target: 20,
    unit: 's',
    rewardCredits: 1400,
    getProgress: (stats, run) => Math.max(stats.bestWanted5Time, run ? run.wanted5Time : 0),
  },
  {
    id: 'm07',
    code: 'MISSION 07',
    title: 'OLD SCHOOL',
    description: 'Drive 2,000m using only the starter PHANTOM X.',
    target: 2000,
    unit: 'm',
    rewardCredits: 800,
    getProgress: (stats, run) =>
      Math.max(stats.bestPhantomDistance, run && run.vehicleId === 'phantom-x' ? run.distance : 0),
  },
  {
    id: 'm08',
    code: 'MISSION 08',
    title: 'SENTINEL SURVIVOR',
    description: 'Survive 15 seconds inside Zone 5: SENTINEL CORE.',
    target: 15,
    unit: 's',
    rewardCredits: 2000,
    getProgress: (stats, run) => Math.max(stats.bestZone5Time, run ? run.zone5Time : 0),
  },
];

/**
 * Tracks real gameplay events and rewards completed missions persistently.
 */
export class MissionManager {
  constructor(saveManager) {
    this.saveManager = saveManager;
    this.newlyCompletedThisRun = [];
  }

  startRun() {
    this.newlyCompletedThisRun = [];
  }

  evaluate(runSnapshot, onComplete) {
    const data = this.saveManager.data;
    const stats = data.missionStats;

    if (runSnapshot) {
      stats.bestSurvivalTime = Math.max(stats.bestSurvivalTime, runSnapshot.duration);
      stats.maxWantedReached = Math.max(stats.maxWantedReached, runSnapshot.maxWanted);
      stats.bestWanted5Time = Math.max(stats.bestWanted5Time, runSnapshot.wanted5Time);
      stats.bestZone5Time = Math.max(stats.bestZone5Time, runSnapshot.zone5Time);
      if (runSnapshot.vehicleId === 'phantom-x') {
        stats.bestPhantomDistance = Math.max(stats.bestPhantomDistance, runSnapshot.distance);
      }
    }

    for (const m of MISSIONS) {
      if (data.completedMissions.includes(m.id)) continue;
      const prog = m.getProgress(stats, runSnapshot);
      if (prog >= m.target) {
        data.completedMissions.push(m.id);
        data.totalCredits += m.rewardCredits;
        this.newlyCompletedThisRun.push(m);
        this.saveManager.save();
        if (onComplete) onComplete(m);
      }
    }
  }

  recordChip() {
    this.saveManager.data.missionStats.totalCreditsCollected++;
  }

  recordNearMiss() {
    this.saveManager.data.missionStats.totalNearMisses++;
  }
}
