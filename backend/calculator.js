const HOURS_PER_MONTH = 720;
const TARGET_UTILISATION = 0.70;
const STORAGE_RATE = 2;
const TRANSFER_RATE = 5;

const VM_TYPES = [
  { name: "Small", capacity: 100, hourlyRate: 4 },
  { name: "Medium", capacity: 200, hourlyRate: 8 },
  { name: "Large", capacity: 400, hourlyRate: 16 }
];

function number(value, field, min = 0) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < min) throw new Error(`${field} must be a valid number >= ${min}`);
  return n;
}
function ceilInstances(rps, capacity) {
  return Math.max(1, Math.ceil(rps / (capacity * TARGET_UTILISATION)));
}

function estimateWorkload(input = {}) {
  const users = number(input.users ?? 1, "users", 1);
  const storageGB = number(input.storageGB ?? input.storage ?? 0, "storageGB");
  const dataOutGB = number(input.dataOutGB ?? input.transfer ?? 0, "dataOutGB");
  const traffic = input.traffic || input.hourlyTraffic || [];
  if (!Array.isArray(traffic) || traffic.length !== 24) {
    throw new Error("traffic must be an array containing exactly 24 hourly requests-per-second values");
  }
  const hourlyTraffic = traffic.map((v, i) => number(v, `traffic[${i}]`));
  const peakRps = Math.max(...hourlyTraffic);
  const maxInstancesByType = VM_TYPES.map(vm => ({
    ...vm,
    instances: ceilInstances(peakRps, vm.capacity)
  }));
  // All VM sizes have the same per-capacity price ratio in the provided rate card;
  // choose the smallest size that can serve the peak with one VM where possible.
  const selectedVM = maxInstancesByType.find(vm => vm.instances === 1) || maxInstancesByType[2];
  const onDemandCompute = hourlyTraffic.reduce((sum, rps) =>
    sum + ceilInstances(rps, selectedVM.capacity) * selectedVM.hourlyRate, 0) * (HOURS_PER_MONTH / 24);
  const reservedCompute = selectedVM.instances * selectedVM.hourlyRate * HOURS_PER_MONTH * 0.60;
  const paasInstancesPerHour = hourlyTraffic.map(rps => ceilInstances(rps, 150));
  const paasCompute = paasInstancesPerHour.reduce((a, b) => a + b, 0) * 6;
  const saasCompute = users * 150;
  const onPremCompute = (240000 / 36) + 3000;
  const storageCost = storageGB * STORAGE_RATE;
  const transferCost = dataOutGB * TRANSFER_RATE;

  const costs = [
    { model: "On-demand IaaS", compute: onDemandCompute },
    { model: "Reserved IaaS", compute: reservedCompute },
    { model: "PaaS", compute: paasCompute },
    { model: "SaaS", compute: saasCompute },
    { model: "On-premise", compute: onPremCompute }
  ].map(item => ({
    ...item,
    storage: storageCost,
    transfer: transferCost,
    total: item.compute + storageCost + transferCost
  }));

  const hourlyPaaSInstances = paasInstancesPerHour;
  const fixedPeakInstanceHours = Math.max(...hourlyPaaSInstances) * 24;
  const scaledInstanceHours = hourlyPaaSInstances.reduce((a, b) => a + b, 0);
  const wastePercent = fixedPeakInstanceHours
    ? Math.max(0, (fixedPeakInstanceHours - scaledInstanceHours) / fixedPeakInstanceHours * 100)
    : 0;
  const scaleUpEvents = hourlyTraffic.reduce((count, current, i) => {
    if (i === 0) return count;
    return count + (paasInstancesPerHour[i] > paasInstancesPerHour[i - 1] ? 1 : 0);
  }, 0);

  return {
    inputs: { users, storageGB, dataOutGB, traffic: hourlyTraffic },
    recommendation: {
      serviceModel: input.osControl || input.osLevelControl ? "IaaS" : "PaaS",
      deploymentModel: input.campusData ?? input.dataMustStayOnCampus ? "Private Cloud" : "Public Cloud",
      reasons: [
        (input.osControl || input.osLevelControl)
          ? "OS-level control is required, so IaaS is recommended."
          : "OS-level control is not required, so managed PaaS is recommended.",
        (input.campusData ?? input.dataMustStayOnCampus)
          ? "Data must remain on campus, so Private Cloud is recommended."
          : "No campus-only data constraint was selected, so Public Cloud is recommended."
      ]
    },
    computeSizing: {
      peakRps,
      selectedVM: selectedVM.name,
      vmInstancesAtPeak: selectedVM.instances,
      targetUtilisation: TARGET_UTILISATION
    },
    monthlyCosts: costs,
    elasticity: {
      hourlyInstances: hourlyPaaSInstances,
      fixedPeakInstanceHours,
      scaledInstanceHours,
      overProvisioningWastePercent: Number(wastePercent.toFixed(2)),
      estimatedScaleUpEvents: scaleUpEvents,
      scaleUpDelayHours: 1,
      note: "Scale-up events indicate possible one-hour exposure; actual SLA breach hours depend on the next-hour traffic and the selected scaling policy."
    }
  };
}

module.exports = { estimateWorkload };
