const jobs = new Map();

function generateJobId() {
    return 'job_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function createJob(sensor_ids, init, end) {
    const jobId = generateJobId();
    jobs.set(jobId, {
        id: jobId,
        status: 'pending',
        sensors: sensor_ids,
        init,
        end,
        result: null,
        error: null,
        createdAt: new Date(),
        completedAt: null
    });
    return jobId;
}

function getJob(jobId) {
    return jobs.get(jobId);
}

function updateJob(jobId, updates) {
    const job = jobs.get(jobId);
    if (job) {
        Object.assign(job, updates);
    }
    return job;
}

function cleanupOldJobs(maxAgeMs = 3600000) {
    const now = Date.now();
    for (const [jobId, job] of jobs) {
        if (now - job.createdAt.getTime() > maxAgeMs) {
            jobs.delete(jobId);
        }
    }
}

setInterval(cleanupOldJobs, 300000);

module.exports = { createJob, getJob, updateJob };