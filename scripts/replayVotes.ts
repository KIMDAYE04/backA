import dbConnect from '../lib/dbConnect'
import Vote from '../models/Vote'

interface MockVote {
  nullifierHash: string
  candidate: string
}

async function generateMockVotes(count: number): Promise<MockVote[]> {
  const candidates = ['Alice', 'Bob', 'Charlie']
  const votes: MockVote[] = []

  for (let i = 0; i < count; i++) {
    votes.push({
      nullifierHash: `mockHash_${i}`, // 실제 환경에서는 ZKP nullifier
      candidate: candidates[Math.floor(Math.random() * candidates.length)],
    })
  }

  return votes
}

async function replayVotes() {
  await dbConnect()

  const mockVotes = await generateMockVotes(300)
  let success = 0
  let duplicate = 0

  const start = Date.now()

  for (const vote of mockVotes) {
    try {
      await Vote.create(vote)
      success++
    } catch (err: any) {
      if (err.code === 11000) duplicate++
      else console.error(err)
    }
  }

  const end = Date.now()
  const duration = end - start

  console.log(`총 시도: ${mockVotes.length}`)
  console.log(`성공: ${success}`)
  console.log(`중복: ${duplicate}`)
  console.log(`총 소요 시간: ${duration}ms`)
  console.log(
    `p95 목표: <150ms per insert → 평균: ${duration / mockVotes.length}ms`
  )
}

replayVotes().then(() => process.exit(0))
