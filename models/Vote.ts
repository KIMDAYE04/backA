import mongoose, { Schema, Model, models } from 'mongoose'

export interface IVote {
  pollId: string
  voter: mongoose.Types.ObjectId
  candidate: string
  timestamp?: Date
  txHash?: string
  nullifierHash?: string
}

const VoteSchema = new Schema<IVote>(
  {
    pollId: { type: String, required: true },
    voter: { type: Schema.Types.ObjectId, ref: 'Voter', required: true },
    candidate: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    txHash: { type: String },
    nullifierHash: { type: String },
  },
  { timestamps: true }
)

// 인덱스
VoteSchema.index({ pollId: 1 })
VoteSchema.index({ nullifierHash: 1 })
VoteSchema.index(
  { pollId: 1, nullifierHash: 1 },
  { unique: true, sparse: true }
)

const Vote: Model<IVote> =
  models.Vote || mongoose.model<IVote>('Vote', VoteSchema)
export default Vote
