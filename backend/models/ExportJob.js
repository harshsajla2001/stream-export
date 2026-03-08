import mongoose from 'mongoose';

const ExportStatus = {
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    FAILED: 'failed',
};

const ExportJobSchema = new mongoose.Schema(
    {
        status: {
            type: String,
            enum: Object.values(ExportStatus),
            default: ExportStatus.PENDING,
        },
        filters: { type: mongoose.Schema.Types.Mixed, default: {} },
        lastCursor: { type: mongoose.Schema.Types.ObjectId, default: null },
        progress: { type: Number, default: 0 },
        totalRows: { type: Number, default: 0 },
        processedRows: { type: Number, default: 0 },
        filePath: { type: String, default: null },
        error: { type: String, default: null },
    },
    { timestamps: true }
);

const ExportJob = mongoose.model('ExportJob', ExportJobSchema);

export { ExportJob, ExportStatus };
