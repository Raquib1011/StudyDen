const mongoose = require("mongoose");
const SpotCheckIn = require("../models/SpotCheckIn");
const { CROWD_LABELS, NOISE_LABELS } = require("../constants/checkInLevels");

// StudyDen covers Dhaka, so hours are reported in Dhaka time, not UTC.
const TIMEZONE = "Asia/Dhaka";

const getNearestLabel = (value, labels) => {
  if (!value) return "N/A";
  const rounded = Math.min(5, Math.max(1, Math.round(value)));
  return labels[rounded] || "N/A";
};

// Crowd, noise and peak hour statistics from all check-ins at a spot.
async function getAnalytics(spotId) {
  const spotObjectId = new mongoose.Types.ObjectId(spotId);
  const [summaryResult, peakHourResult, last24HoursCount, last7DaysCount] = await Promise.all([
    SpotCheckIn.aggregate([
      { $match: { spot: spotObjectId } },
      { $group: { _id: "$spot", averageCrowdLevel: { $avg: "$crowdLevel" }, averageNoiseLevel: { $avg: "$noiseLevel" }, totalCheckIns: { $sum: 1 }, latestCheckInAt: { $max: "$checkedInAt" } } },
    ]),
    SpotCheckIn.aggregate([
      { $match: { spot: spotObjectId } },
      { $project: { hour: { $hour: { date: "$checkedInAt", timezone: TIMEZONE } } } },
      { $group: { _id: "$hour", count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 1 },
    ]),
    SpotCheckIn.countDocuments({ spot: spotId, checkedInAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
    SpotCheckIn.countDocuments({ spot: spotId, checkedInAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }),
  ]);

  const summary = summaryResult[0] || null;
  const peakHour = peakHourResult[0] || null;

  return {
    averageCrowdLevel: summary ? Number(summary.averageCrowdLevel.toFixed(1)) : 0,
    averageCrowdLabel: summary ? getNearestLabel(summary.averageCrowdLevel, CROWD_LABELS) : "N/A",
    averageNoiseLevel: summary ? Number(summary.averageNoiseLevel.toFixed(1)) : 0,
    averageNoiseLabel: summary ? getNearestLabel(summary.averageNoiseLevel, NOISE_LABELS) : "N/A",
    totalCheckIns: summary ? summary.totalCheckIns : 0,
    latestCheckInAt: summary ? summary.latestCheckInAt : null,
    peakHour: peakHour ? { hour: peakHour._id, label: `${String(peakHour._id).padStart(2, "0")}:00 - ${String((peakHour._id + 1) % 24).padStart(2, "0")}:00`, totalCheckIns: peakHour.count } : null,
    recentCheckIns: { last24Hours: last24HoursCount, last7Days: last7DaysCount },
  };
}

module.exports = { getAnalytics };
