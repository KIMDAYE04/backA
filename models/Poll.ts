import mongoose, { Schema, Model, models } from 'mongoose'

interface ICandidate {
  id: string
  label: string
}

export interface IPoll {
  pollId: string
  creatorWallet: string
  title: string
  description?: string
  candidates: ICandidate[]
  startTime: Date
  endTime: Date
  merkleRoot?: string
  createdAt: Date
  updatedAt: Date
}

const PollSchema = new Schema<IPoll>(
  {
    pollId: { type: String, required: true, unique: true },
    creatorWallet: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String },
    candidates: [
      {
        id: { type: String, required: true },
        label: { type: String, required: true },
      },
    ],
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    merkleRoot: { type: String },
  },
  { timestamps: true }
)

// 인덱스
PollSchema.index({ creatorWallet: 1, createdAt: -1 })
PollSchema.index({ endTime: 1 })

const Poll: Model<IPoll> =
  models.Poll || mongoose.model<IPoll>('Poll', PollSchema)
export default Poll
