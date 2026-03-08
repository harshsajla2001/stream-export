import mongoose from 'mongoose';
import connectToDatabase from '../config/db.js';
import UserData from '../models/UserData.js';
import dotenv from 'dotenv';

dotenv.config();

async function seed(count = 100000) {
    await connectToDatabase();

    console.log(`Seeding ${count} documents...`);

    const roles = ['admin', 'editor', 'viewer', 'user'];
    const statuses = ['active', 'inactive'];

    let batchSize = 5000;
    let batches = Math.ceil(count / batchSize);

    for (let i = 0; i < batches; i++) {
        const users = [];
        const currentBatchSize = Math.min(batchSize, count - i * batchSize);

        for (let j = 0; j < currentBatchSize; j++) {
            const id = i * batchSize + j;
            users.push({
                name: `User ${id}`,
                email: `user${id}@example.com`,
                role: roles[Math.floor(Math.random() * roles.length)],
                status: statuses[Math.floor(Math.random() * statuses.length)],
            });
        }

        try {
            await UserData.insertMany(users, { ordered: false });
            process.stdout.write(`\rProgress: ${Math.round(((i + 1) / batches) * 100)}%`);
        } catch (err) {
            if (err.code !== 11000) throw err;
        }
    }

    console.log('\nSeeding completed!');
    process.exit(0);
}

const count = parseInt(process.argv[2]) || 10000;
seed(count);
