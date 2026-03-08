import mongoose from 'mongoose';
import { stringify } from 'csv-stringify';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import connectToDatabase from '../config/db.js';
import { ExportJob, ExportStatus } from '../models/ExportJob.js';
import UserData from '../models/UserData.js';

dotenv.config();

const EXPORT_DIR = './public/exports';

if (!fs.existsSync(EXPORT_DIR)) {
    fs.mkdirSync(EXPORT_DIR, { recursive: true });
}

async function processJobs() {
    await connectToDatabase();
    console.log('Worker started. Checking for jobs...');

    while (true) {
        const job = await ExportJob.findOne({
            status: { $in: [ExportStatus.PENDING, ExportStatus.PROCESSING] },
        }).sort({ createdAt: 1 });

        if (job) {
            console.log(`Processing job ${job._id}... status: ${job.status}`);
            try {
                await executeExport(job);
            } catch (error) {
                console.error(`Job ${job._id} failed:`, error);
                job.status = ExportStatus.FAILED;
                job.error = error.message;
                await job.save();
            }
        } else {
            await new Promise((resolve) => setTimeout(resolve, 5000));
        }
    }
}

async function executeExport(job) {
    job.status = ExportStatus.PROCESSING;
    await job.save();

    const filePath = path.join(EXPORT_DIR, `job-${job._id}.csv`);
    job.filePath = filePath;
    await job.save();

    const isResuming = job.lastCursor !== null;
    const outputStream = fs.createWriteStream(filePath, { flags: isResuming ? 'a' : 'w' });

    const stringifier = stringify({
        header: !isResuming,
        columns: ['_id', 'name', 'email', 'role', 'status', 'createdAt'],
    });

    stringifier.pipe(outputStream);

    const filters = buildMongoFilters(job.filters);

    if (job.lastCursor) {
        filters._id = { $gt: job.lastCursor };
    }

    const cursor = UserData.find(filters).sort({ _id: 1 }).cursor();

    let count = job.processedRows || 0;

    for (let doc = await cursor.next(); doc != null; doc = await cursor.next()) {
        stringifier.write([
            doc._id.toString(),
            doc.name,
            doc.email,
            doc.role,
            doc.status,
            doc.createdAt.toISOString(),
        ]);

        count++;

        if (count % 1000 === 0) {
            job.processedRows = count;
            job.lastCursor = doc._id;
            job.progress = Math.round((count / job.totalRows) * 100);
            await job.save();
            console.log(`Job ${job._id} progress: ${job.progress}% (${count}/${job.totalRows})`);
        }
    }

    stringifier.end();

    await new Promise((resolve, reject) => {
        outputStream.on('finish', resolve);
        outputStream.on('error', reject);
    });

    job.status = ExportStatus.COMPLETED;
    job.progress = 100;
    job.processedRows = count;
    await job.save();
    console.log(`Job ${job._id} completed! File saved to ${filePath}`);
}

function buildMongoFilters(filters) {
    const query = {};
    if (!filters) return query;
    if (filters.name) query.name = { $regex: filters.name, $options: 'i' };
    if (filters.status) query.status = filters.status;
    if (filters.role) query.role = filters.role;
    return query;
}

processJobs().catch((err) => {
    console.error('Worker crashed:', err);
    process.exit(1);
});
