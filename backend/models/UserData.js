import mongoose from 'mongoose';

const UserDataSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, index: true },
        email: { type: String, required: true, unique: true },
        role: { type: String, required: true, index: true },
        status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    },
    { timestamps: true }
);

UserDataSchema.index({ _id: 1 });

const UserData = mongoose.model('UserData', UserDataSchema);

export default UserData;
