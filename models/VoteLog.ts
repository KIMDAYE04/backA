// models/VoteLog.ts
import mongoose, { Schema, model, models } from 'mongoose'

const VoteLogSchema = new Schema(
  {
    email: { type: String, required: true },
    target: { type: String, required: true },
    ip: { type: String },
  },
  { timestamps: true }
)

export default models.VoteLog || model('VoteLog', VoteLogSchema)
