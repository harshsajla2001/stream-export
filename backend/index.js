import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import path from "path";
import fs from 'fs';
import dotenv from 'dotenv';
import helmet from 'helmet';
import connectToDatabase from './config/db.js';
import UserData from './models/UserData.js';
import { ExportJob, ExportStatus } from './models/ExportJob.js';

dotenv.config({
    path: "./.env"
})
const app = express();

app.use(express.json());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(cors());
app.use(helmet());
app.use(helmet.crossOriginResourcePolicy({ policy: "cross-origin" }));

const PORT = process.env.PORT || 3001;

// 1. Initiate Export
app.post("/api/export", async (req, res) => {
    try {
        const { filters } = req.body;
        const mongoFilters = buildFilters(filters);
        const totalRows = await UserData.countDocuments(mongoFilters);

        if (totalRows === 0) {
            return res.status(400).json({ error: 'No data matches the selected filters' });
        }

        const job = await ExportJob.create({
            status: ExportStatus.PENDING,
            filters: filters || {},
            totalRows,
            progress: 0,
        });

        res.status(201).json({ jobId: job._id, totalRows });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 2. Check Status
app.get("/api/export/:id/status", async (req, res) => {
    try {
        const job = await ExportJob.findById(req.params.id);
        if (!job) return res.status(404).json({ error: 'Job not found' });

        res.json({
            id: job._id,
            status: job.status,
            progress: job.progress,
            processedRows: job.processedRows,
            totalRows: job.totalRows,
            error: job.error,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 3. Download CSV
app.get("/api/export/:id/download", async (req, res) => {
    try {
        const job = await ExportJob.findById(req.params.id);
        if (!job || job.status !== ExportStatus.COMPLETED || !job.filePath) {
            return res.status(400).json({ error: 'File not ready' });
        }

        const filePath = path.resolve(job.filePath);
        if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found' });

        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const fileName = `user-export-${timestamp}.csv`;

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

        const fileStream = fs.createReadStream(filePath);
        fileStream.pipe(res);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

function buildFilters(filters) {
    const query = {};
    if (!filters) return query;
    if (filters.name) query.name = { $regex: filters.name, $options: 'i' };
    if (filters.status) query.status = filters.status;
    if (filters.role) query.role = filters.role;
    return query;
}

app.get("/", (req, res) => {
    res.send("Scalable Export API is running!");
});

connectToDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}).catch(err => console.log(err));
